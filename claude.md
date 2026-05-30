# claude.md

Este archivo le indica a Claude cómo trabajar en este proyecto. Léelo completo antes de responder cualquier pregunta o escribir cualquier código.

---

## Propósito del proyecto

Agente autónomo en español que recibe consultas de viaje en lenguaje natural, busca vuelos reales con Duffel API, refresca el precio de la oferta seleccionada y evalúa matemáticamente si el viaje cabe en el presupuesto del usuario.

El agente no es un buscador de vuelos. Es un sistema que razona sobre datos de vuelos para responder una pregunta de presupuesto.

---

## Documentos que debes leer antes de cualquier tarea

Estos documentos son la fuente de verdad del proyecto. No se modifican durante el desarrollo. Ante cualquier duda, se consulta aquí antes de proponer código.

| Orden | Archivo | Qué define |
|---|---|---|
| 1 | `docs/brief-agent.md` | Propósito, caso de uso principal, stack, herramientas y DoD |
| 2 | `docs/architecture.md` | Capas, flujo end-to-end, responsabilidades por módulo y variables de entorno |
| 3 | `docs/plan-agent.md` | Fases de ejecución, alcance, riesgos y cronograma |
| 4 | `docs/rules/01-reglas-desarrollo.md` | Separación de responsabilidades y protocolo de extensión |
| 5 | `docs/rules/05-testing.md` | Qué se mockea, cobertura mínima y checklist de cierre |
| 6 | `docs/rules/06-seguridad.md` | Qué nunca se loguea, qué nunca se commitea |
| 7 | `docs/rules/07-credenciales.md` | Checklist de entorno y variables requeridas |

---

## Stack

- TypeScript ESM, Node.js ≥ 20
- LangChain — composición y orquestación del agente
- OpenRouter — modelo de lenguaje
- Duffel API v2 — búsqueda y precio de vuelos, Bearer token fijo, sin OAuth2
- Zod — validación de variables de entorno
- Vitest — pruebas con mocks

---

## Estructura de capas

```
src/index.ts                     ← entrada CLI, sin lógica de negocio
src/agent/runAgent.ts            ← ejecución, executor inyectable para tests
src/agent/createAgent.ts         ← único punto de registro de herramientas
src/agent/model.ts               ← modelo OpenRouter
src/agent/prompt.ts              ← instrucciones del agente
src/agent/tools/
  calculator.ts                  ← operaciones matemáticas
  currentTime.ts                 ← hora actual en es-CO
  searchFlights.ts               ← busca vuelos, delega a src/lib/duffel/
  calculateTripBudget.ts         ← refresca precio y evalúa presupuesto
src/lib/duffel/
  client.ts                      ← headers y configuración base de Duffel
  createOfferRequest.ts          ← POST /air/offer_requests
  getOffer.ts                    ← GET /air/offers/{id}
  types.ts                       ← tipos TypeScript de Duffel
src/config/env.ts                ← única fuente de variables de entorno
```

---

## Reglas que siempre debes respetar

**Arquitectura:**
- Ningún módulo lee `process.env` directamente. Todo pasa por `src/config/env.ts`.
- Las herramientas del agente no hacen llamadas HTTP directas. Delegan a `src/lib/duffel/`.
- Las nuevas herramientas solo se registran en `src/agent/createAgent.ts`.
- Los headers de autenticación de Duffel solo se construyen en `src/lib/duffel/client.ts`.

**Duffel:**
- `calculateTripBudget` siempre llama a `getOffer` antes de calcular. Nunca usa el precio del offer request directamente.
- Las ofertas expiran en ~30 minutos. El refresco con `GET /air/offers/{id}` es obligatorio, no opcional.
- Duffel API nunca se llama desde frontend. Solo desde `src/lib/duffel/`.

**Seguridad:**
- Nunca escribir `DUFFEL_ACCESS_TOKEN` ni `OPENROUTER_API_KEY` con valores reales en ningún archivo.
- Nunca loguear tokens, credenciales ni headers de autenticación.
- `.env.local` y `.env.production` nunca se commitean.

**Testing:**
- Ningún test llama a `api.duffel.com` ni a OpenRouter de forma real. Todo se mockea.
- Antes de cerrar cualquier tarea: `npm run test`, `npm run lint` y `npm run typecheck` deben pasar en verde.
- Ningún test contiene tokens ni credenciales reales.

**Agente:**
- El agente responde siempre en español.
- El agente no inventa precios ni datos. Si le falta información, la solicita.
- Los precios del test mode de Duffel no se presentan como tarifas reales de mercado.

---

## Qué nunca debes hacer en este repo

- Leer `process.env` fuera de `src/config/env.ts`.
- Registrar herramientas en otro lugar que no sea `src/agent/createAgent.ts`.
- Hacer llamadas HTTP a Duffel desde las herramientas directamente.
- Calcular presupuesto sin haber refrescado el precio con `getOffer` primero.
- Proponer código con credenciales reales en cualquier archivo.
- Cerrar una tarea sin que los tres comandos de calidad pasen en verde.
- Modificar los archivos en `docs/rules/` — son la constitución del proyecto.

---

## Cómo extender el agente con una herramienta nueva

1. Crear `src/agent/tools/nombreHerramienta.ts`
2. Si necesita API externa, crear `src/lib/nombreServicio/`
3. Registrar en `src/agent/createAgent.ts`
4. Escribir tests con mocks
5. Actualizar `src/agent/prompt.ts`
6. Ejecutar `npm run test`, `npm run lint`, `npm run typecheck`

Ver protocolo completo en `docs/rules/01-reglas-desarrollo.md`.