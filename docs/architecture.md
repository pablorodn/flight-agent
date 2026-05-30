# Architecture

## Documentos del proyecto

| Archivo | Propósito |
|---|---|
| `docs/brief-agent.md` | Propósito, límites y DoD |
| `docs/architecture.md` | Estructura técnica y flujo end-to-end — **este archivo** |
| `docs/plan-agent.md` | Fases de ejecución y cronograma |
| `docs/rules/01-reglas-desarrollo.md` | Reglas de trabajo y extensión del agente |
| `docs/rules/05-testing.md` | Reglas de pruebas y criterios de calidad |
| `docs/rules/06-seguridad.md` | Reglas de seguridad y manejo de credenciales |
| `docs/rules/07-credenciales.md` | Checklist de entorno antes de ejecutar |

> Estos documentos son la fuente de verdad del proyecto. No se modifican durante el desarrollo. Ante cualquier duda, se consulta aquí antes de escribir código.

---

## Visión general

Este proyecto implementa un agente autónomo con LangChain que integra herramientas propias y la API de Duffel para buscar vuelos, confirmar precios y evaluar presupuestos de viaje en lenguaje natural.

La arquitectura está organizada en capas con responsabilidades claras. Cada capa tiene un único propósito y no invade la responsabilidad de las demás. Esta separación permite probar piezas de forma aislada, agregar herramientas sin reescribir el agente, y entender rápidamente dónde modificar cada tipo de cambio.

Para las reglas de trabajo sobre esta arquitectura, ver `docs/rules/01-reglas-desarrollo.md`.

---

## Flujo end-to-end

```
Usuario (consola)
    │
    ▼
src/index.ts                          ← Capa de entrada: recibe el input
    │
    ▼
src/agent/runAgent.ts                 ← Capa de ejecución: coordina el proceso
    │
    ▼
src/agent/createAgent.ts              ← Capa de composición: arma modelo + prompt + tools
    │
    ├── src/agent/model.ts            ← Crea ChatOpenAI apuntando a OpenRouter
    ├── src/agent/prompt.ts           ← Define instrucciones y comportamiento del agente
    └── src/agent/tools/*             ← Herramientas disponibles para el agente
            │
            ├── calculator.ts
            ├── currentTime.ts
            ├── searchFlights.ts       ← Invoca src/lib/duffel/createOfferRequest.ts
            └── calculateTripBudget.ts ← Invoca src/lib/duffel/getOffer.ts
                    │
                    ▼
            src/lib/duffel/            ← Capa de integración Duffel (no es tool del agente)
                    ├── client.ts
                    ├── createOfferRequest.ts
                    ├── getOffer.ts
                    └── types.ts
    │
    ▼
src/config/env.ts                     ← Capa de configuración: carga y valida variables
    │
    ▼
Usuario recibe respuesta en español
```

---

## Responsabilidades por módulo

### Capa de entrada
- **`src/index.ts`**
  - Recibe el input del usuario desde consola.
  - Llama a `runAgent` con el input.
  - Imprime la respuesta final.
  - No contiene lógica de negocio.

### Capa de ejecución
- **`src/agent/runAgent.ts`**
  - Expone la función `runAgent(input, executor?)`.
  - Crea o recibe un `AgentExecutor` inyectable.
  - Permite inyección del executor para tests aislados sin llamadas reales.
  - No conoce los detalles de las herramientas ni del modelo.

### Capa de composición
- **`src/agent/createAgent.ts`**
  - Ensambla modelo, prompt y herramientas en un `AgentExecutor`.
  - Es el único punto donde se registran herramientas nuevas.
  - Para agregar una herramienta, solo se modifica este archivo. Ver `docs/rules/01-reglas-desarrollo.md`.

- **`src/agent/model.ts`**
  - Crea el `ChatOpenAI` configurado contra OpenRouter.
  - Lee configuración exclusivamente desde `src/config/env.ts`.

- **`src/agent/prompt.ts`**
  - Define las instrucciones del agente: idioma, tono, cuándo usar herramientas.
  - No contiene lógica de negocio ni referencias a herramientas específicas por nombre interno.

### Capa de herramientas
- **`src/agent/tools/calculator.ts`**
  - Evalúa operaciones matemáticas simples.
  - Nota: usa `Function(...)` — no apto para producción. Reemplazar por parser seguro en evolución futura.

- **`src/agent/tools/currentTime.ts`**
  - Devuelve la hora actual en formato HH:MM:SS usando locale `es-CO`.

- **`src/agent/tools/searchFlights.ts`**
  - Herramienta del agente para buscar vuelos.
  - Recibe parámetros estructurados: origen IATA, destino IATA, fecha de ida, fecha de regreso opcional, número de adultos, clase de cabina.
  - Mapea destinos en lenguaje natural a códigos IATA cuando sea necesario.
  - Delega la llamada HTTP a `src/lib/duffel/createOfferRequest.ts`.
  - Devuelve al agente la oferta más barata encontrada con precio, aerolínea y fechas.

- **`src/agent/tools/calculateTripBudget.ts`**
  - Herramienta del agente para confirmar precio actualizado y evaluar presupuesto.
  - Recibe el ID de la oferta seleccionada, el presupuesto del usuario y los costos adicionales estimados.
  - Delega el refresco de precio a `src/lib/duffel/getOffer.ts`.
  - Suma el precio del vuelo confirmado con los costos adicionales.
  - Determina si el viaje cabe en el presupuesto y calcula el saldo restante o faltante.
  - Devuelve al agente el desglose completo: vuelo, impuestos, total, presupuesto y resultado.

### Capa de integración Duffel
Esta capa no es parte del agente directamente. Es la librería de acceso a la API de Duffel que las herramientas invocan. No contiene lógica de negocio del agente.

- **`src/lib/duffel/client.ts`**
  - Centraliza la configuración base: `DUFFEL_BASE_URL`, versión de API `DUFFEL_API_VERSION` y los headers comunes requeridos por Duffel.
  - Headers que gestiona: `Authorization: Bearer <token>`, `Duffel-Version`, `Accept`, `Content-Type`, `Accept-Encoding: gzip`.
  - Lee `DUFFEL_ACCESS_TOKEN` exclusivamente desde `src/config/env.ts`.
  - Toda llamada HTTP a Duffel pasa por este cliente.
  - Nunca loguea el token ni los headers de autenticación. Ver `docs/rules/06-seguridad.md`.

- **`src/lib/duffel/createOfferRequest.ts`**
  - Implementa `createOfferRequest(params)`.
  - Llama a `POST /air/offer_requests?return_offers=true`.
  - Construye el body con `slices`, `passengers` y `cabin_class`.
  - Para ida y vuelta envía 2 slices. Para solo ida envía 1 slice.
  - Devuelve el array de ofertas (`data.offers`) ordenadas por precio ascendente.

- **`src/lib/duffel/getOffer.ts`**
  - Implementa `getOffer(offerId)`.
  - Llama a `GET /air/offers/{id}`.
  - Devuelve la oferta con precio actualizado, impuestos y fecha de expiración.
  - Usar siempre antes del cálculo final de presupuesto para evitar trabajar con precios desactualizados.

- **`src/lib/duffel/types.ts`**
  - Define los tipos TypeScript para los recursos de Duffel: `Offer`, `OfferRequest`, `Slice`, `Segment`, `Passenger`.
  - Es la única fuente de tipos para la capa de integración Duffel.

### Capa de configuración
- **`src/config/env.ts`**
  - Carga `.env.local` por defecto y `.env.production` cuando `NODE_ENV=production`.
  - Valida todas las variables de entorno con Zod antes de que el agente ejecute.
  - Si falta una variable requerida, el sistema falla de forma controlada con un mensaje claro.
  - Variables requeridas: `OPENROUTER_API_KEY`, `DUFFEL_ACCESS_TOKEN`.
  - Variables con default: `OPENROUTER_MODEL`, `OPENROUTER_BASE_URL`, `OPENROUTER_TEMPERATURE`, `DUFFEL_BASE_URL`, `DUFFEL_API_VERSION`.
  - Ver checklist completo en `docs/rules/07-credenciales.md`.

---

## Variables de entorno

| Variable | Requerida | Default |
|---|---|---|
| `OPENROUTER_API_KEY` | Sí | — |
| `OPENROUTER_MODEL` | No | `openai/gpt-4o-mini` |
| `OPENROUTER_BASE_URL` | No | `https://openrouter.ai/api/v1` |
| `OPENROUTER_TEMPERATURE` | No | `0` |
| `OPENROUTER_HTTP_REFERER` | No | — |
| `OPENROUTER_APP_TITLE` | No | — |
| `DUFFEL_ACCESS_TOKEN` | Sí | — |
| `DUFFEL_BASE_URL` | No | `https://api.duffel.com` |
| `DUFFEL_API_VERSION` | No | `v2` |

Para el checklist de configuración local, ver `docs/rules/07-credenciales.md`.

---

## Decisiones de diseño

- **TypeScript ESM** para alineación con el ecosistema moderno de Node.js.
- **Validación temprana de entorno** con Zod: el sistema no arranca si falta configuración crítica.
- **OpenRouter** integrado a través de la superficie compatible con OpenAI, con headers específicos del proveedor.
- **Executor inyectable** en `runAgent` para tests aislados y rápidos sin llamadas reales al LLM.
- **Capa `src/lib/duffel/` separada** de las tools: las herramientas del agente son la interfaz de decisión; la librería Duffel es el mecanismo de acceso. Esta separación permite mockear Duffel en tests sin tocar las herramientas.
- **Bearer token fijo de Duffel**: a diferencia de OAuth2, el token no expira en cada sesión ni requiere renovación automática. Se lee una vez desde `src/config/env.ts` y se usa en cada request.
- **`return_offers=true` en el offer request**: permite obtener las ofertas de vuelo en una sola llamada sin necesidad de un segundo request de listado.
- **Refresco obligatorio con `GET /air/offers/{id}`** antes del cálculo final: las ofertas pueden cambiar de precio o expirar (~30 min). El agente siempre trabaja con el precio más reciente.
- **Una sola herramienta por responsabilidad**: `searchFlights` busca y selecciona la oferta más barata; `calculateTripBudget` refresca precio y evalúa. El agente decide cuándo usar cada una.

---

## Estructura de archivos

```
src/
  index.ts
  config/
    env.ts
  agent/
    runAgent.ts
    createAgent.ts
    model.ts
    prompt.ts
    tools/
      calculator.ts
      currentTime.ts
      searchFlights.ts
      calculateTripBudget.ts
  lib/
    duffel/
      client.ts
      createOfferRequest.ts
      getOffer.ts
      types.ts
docs/
  brief-agent.md
  architecture.md
  plan-agent.md
  rules/
    01-reglas-desarrollo.md
    05-testing.md
    06-seguridad.md
    07-credenciales.md
tests/
  calculator.test.ts
  currentTime.test.ts
  searchFlights.test.ts
  calculateTripBudget.test.ts
  runAgent.test.ts
  env.test.ts
  duffel/
    createOfferRequest.test.ts
    getOffer.test.ts
```

---

## Evolución recomendada

- Reemplazar `Function(...)` en `calculator.ts` por un parser/evaluador matemático seguro antes de cualquier uso en producción.
- Cambiar el token `duffel_test_*` por un live token cuando se requiera operar con datos productivos reales.
- Agregar logging estructurado cuando se necesiten diagnósticos de runtime más profundos — sin loguear tokens ni datos sensibles.
- Agregar nuevas herramientas bajo `src/agent/tools/` y registrarlas en `createAgent.ts`. Ver protocolo en `docs/rules/01-reglas-desarrollo.md`.
- Considerar `GET /air/cities` de Duffel para resolución dinámica de códigos IATA si el agente necesita manejar destinos más variados.
