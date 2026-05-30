# Plan de ejecución del agente de viajes

## Documentos del proyecto

| Archivo | Propósito |
|---|---|
| `docs/brief-agent.md` | Propósito, límites y DoD |
| `docs/architecture.md` | Estructura técnica y flujo end-to-end |
| `docs/plan-agent.md` | Fases de ejecución y cronograma — **este archivo** |
| `docs/rules/01-reglas-desarrollo.md` | Reglas de trabajo y extensión del agente |
| `docs/rules/05-testing.md` | Reglas de pruebas y criterios de calidad |
| `docs/rules/06-seguridad.md` | Reglas de seguridad y manejo de credenciales |
| `docs/rules/07-credenciales.md` | Checklist de entorno antes de ejecutar |

> Estos documentos son la fuente de verdad del proyecto. No se modifican durante el desarrollo. Ante cualquier duda, se consulta aquí antes de escribir código.

---

## 1. Objetivo del plan

Construir un agente autónomo en español, basado en TypeScript + Node.js + LangChain + OpenRouter + Duffel API, capaz de:

- Recibir una consulta de viaje en lenguaje natural.
- Buscar vuelos reales usando la API de Duffel en test mode.
- Confirmar precio actualizado antes del cálculo final.
- Evaluar matemáticamente si el viaje cabe en el presupuesto del usuario.
- Responder con claridad, en español, con datos verificados.

Este plan traduce el brief en pasos ejecutables. Cada fase tiene un objetivo concreto, actividades definidas, entregables verificables y un criterio de salida que no puede obviarse.

Para entender el propósito completo del proyecto, leer primero `docs/brief-agent.md`.
Para entender la estructura técnica, leer `docs/architecture.md`.

---

## 2. Principios de ejecución

1. **Leer antes de escribir código.** Antes de cualquier tarea, confirmar que se entendieron `docs/brief-agent.md`, `docs/architecture.md` y todos los documentos en `docs/rules/`.
2. **Cambios pequeños y verificables.** Cada avance debe poder ejecutarse, probarse y explicarse de forma independiente.
3. **Consistencia arquitectónica.** Respetar la separación de capas definida en `docs/architecture.md`. No mezclar responsabilidades entre módulos.
4. **Seguridad no negociable.** Ningún cambio expone el token de Duffel ni las credenciales de OpenRouter. Ver `docs/rules/06-seguridad.md` y `docs/rules/07-credenciales.md`.
5. **Pruebas antes de cerrar.** Ninguna tarea se marca como done sin pruebas en verde. Ver `docs/rules/05-testing.md`.
6. **Documentar decisiones relevantes.** Cambios en comportamiento, límites o configuración quedan registrados.
7. **Evolución segura.** Ningún cambio rompe la ejecución por consola ni las pruebas existentes.

---

## 3. Alcance funcional

### Incluye

- Entrada de consultas de viaje en lenguaje natural desde consola.
- Interpretación de intención: destino, presupuesto, moneda, origen, fechas, número de pasajeros.
- Búsqueda de vuelos en test mode de Duffel via `POST /air/offer_requests`.
- Selección de la oferta más barata.
- Refresco de precio actualizado via `GET /air/offers/{id}` antes del cálculo final.
- Evaluación matemática del presupuesto total del viaje.
- Respuestas en español, claras y con datos verificados.
- Herramientas existentes preservadas: calculadora y hora actual.
- Validación estricta de configuración antes de ejecutar.
- Tests con mocks para Duffel y OpenRouter.

### No incluye

- Reserva o compra de vuelos.
- Interfaz web o API REST.
- Persistencia de datos o memoria entre sesiones.
- Orquestación multiagente.
- Tarifas productivas en tiempo real (se usa test mode de Duffel con Duffel Airways).
- Hoteles, transporte local u otros servicios de viaje más allá del vuelo.

---

## 4. Fases de ejecución

---

### Fase 0 — Alineación y línea base

**Objetivo:** confirmar que el entorno base funciona y que todo el equipo comparte el mismo contexto antes de introducir cambios.

**Actividades:**

- Leer y confirmar entendimiento de `docs/brief-agent.md`, `docs/architecture.md` y todos los documentos en `docs/rules/`.
- Verificar que el proyecto base ejecuta correctamente: `npm run dev`, `npm run test`, `npm run lint`, `npm run typecheck`.
- Revisar vulnerabilidades conocidas en dependencias (`npm audit`) y documentar decisión sobre cada una.
- Completar el checklist de entorno de `docs/rules/07-credenciales.md` para las variables actuales (OpenRouter).
- Definir la lista de escenarios de uso prioritarios para el agente de viajes.

**Entregables:**

- Confirmación de que el entorno base pasa todos los checks de calidad.
- Lista de escenarios prioritarios acordados.
- Estado documentado de vulnerabilidades conocidas.

**Criterio de salida:**

- `npm run test`, `npm run lint` y `npm run typecheck` pasan sin errores.
- Todo el equipo entiende el mismo objetivo y las reglas de trabajo.

---

### Fase 1 — Configuración de entorno Duffel

**Objetivo:** incorporar el token de Duffel al proyecto de forma segura y validada.

**Actividades:**

- Obtener el access token de test mode desde el Dashboard de Duffel: Developers → Access tokens. El token tiene el prefijo `duffel_test_`.
- Agregar `DUFFEL_ACCESS_TOKEN` a `.env.local`. Opcionalmente agregar `DUFFEL_BASE_URL` y `DUFFEL_API_VERSION` si se quieren sobrescribir los defaults.
- Agregar las nuevas variables a `.env.example` con placeholders seguros (sin valores reales).
- Actualizar `src/config/env.ts` para validar `DUFFEL_ACCESS_TOKEN` con Zod como variable requerida.
- Verificar que el sistema falla de forma controlada y con mensaje claro si falta el token de Duffel.
- Seguir el checklist completo de `docs/rules/07-credenciales.md` antes de continuar.

**Entregables:**

- `DUFFEL_ACCESS_TOKEN` validado en `src/config/env.ts`.
- `.env.example` actualizado con los placeholders de Duffel.
- Test de validación de entorno actualizado para la nueva variable.

**Criterio de salida:**

- El sistema arranca correctamente cuando `DUFFEL_ACCESS_TOKEN` está presente.
- El sistema falla con mensaje claro cuando `DUFFEL_ACCESS_TOKEN` no está.
- El token real no aparece en código ni en historial de git. Ver `docs/rules/06-seguridad.md`.

---

### Fase 2 — Integración de la librería Duffel

**Objetivo:** construir la capa `src/lib/duffel/` que permite al agente comunicarse con la API de Duffel.

**Actividades:**

- Implementar `src/lib/duffel/types.ts`: tipos TypeScript para `Offer`, `OfferRequest`, `Slice`, `Segment`, `Passenger`.
- Implementar `src/lib/duffel/client.ts`: cliente base con `DUFFEL_BASE_URL`, `DUFFEL_API_VERSION` y los headers requeridos por Duffel (`Authorization`, `Duffel-Version`, `Accept`, `Content-Type`, `Accept-Encoding: gzip`).
- Implementar `src/lib/duffel/createOfferRequest.ts`: llamada a `POST /air/offer_requests?return_offers=true`. Construye slices para ida o ida y vuelta según los parámetros recibidos. Devuelve las ofertas ordenadas por precio ascendente.
- Implementar `src/lib/duffel/getOffer.ts`: llamada a `GET /air/offers/{id}`. Devuelve precio actualizado, impuestos y fecha de expiración.
- Escribir tests con mocks para cada módulo. Ver `docs/rules/05-testing.md`.
- Verificar que ningún módulo loguea el token ni datos sensibles. Ver `docs/rules/06-seguridad.md`.

**Entregables:**

- Capa `src/lib/duffel/` completa y testeada con mocks.
- Tests de happy path y al menos un test de error por módulo.

**Criterio de salida:**

- Todos los tests de `tests/duffel/` pasan con mocks sin llamadas reales a la API.
- `npm run lint` y `npm run typecheck` pasan sin errores.
- Ningún módulo expone el token de Duffel en logs ni en outputs.

---

### Fase 3 — Herramientas del agente para vuelos

**Objetivo:** construir las herramientas que el agente usará para buscar vuelos y evaluar presupuestos.

**Actividades:**

- Implementar `src/agent/tools/searchFlights.ts`: herramienta que recibe parámetros de búsqueda (origen, destino, fechas, pasajeros, clase), delega a `createOfferRequest` y devuelve la oferta más barata al agente con ID, precio, aerolínea y fechas.
- Implementar `src/agent/tools/calculateTripBudget.ts`: herramienta que recibe el ID de oferta y el presupuesto del usuario, refresca el precio via `getOffer`, suma costos adicionales y determina si el viaje cabe en el presupuesto.
- Registrar ambas herramientas en `src/agent/createAgent.ts`. Este es el único punto de registro. Ver `docs/rules/01-reglas-desarrollo.md`.
- Definir claramente el input y output de cada herramienta para que el agente las use correctamente.
- Escribir tests con mocks para ambas herramientas. Ver `docs/rules/05-testing.md`.

**Entregables:**

- Dos nuevas herramientas implementadas, registradas y testeadas.
- `src/agent/createAgent.ts` actualizado con las nuevas herramientas.

**Criterio de salida:**

- El agente puede invocar `searchFlights` y `calculateTripBudget` de forma aislada en tests.
- Los tests de las herramientas pasan con mocks de Duffel.
- Las herramientas existentes (`calculator`, `current_time`) siguen funcionando sin cambios.

---

### Fase 4 — Comportamiento del agente

**Objetivo:** ajustar el prompt y la lógica del agente para que razone correctamente sobre consultas de viaje.

**Actividades:**

- Actualizar `src/agent/prompt.ts` para incluir instrucciones sobre cuándo usar `searchFlights` y `calculateTripBudget`.
- Definir el flujo de razonamiento esperado: interpretar intención → extraer parámetros → buscar vuelos → refrescar precio → calcular presupuesto → responder.
- Validar que el agente solicita datos faltantes al usuario si los necesita (origen, fechas, número de pasajeros).
- Validar que el agente responde en español con el precio del vuelo, los impuestos, el total estimado del viaje y si cabe o no en el presupuesto.
- Validar los escenarios definidos en Fase 0.

**Entregables:**

- Prompt actualizado con instrucciones para el flujo de viajes.
- Comportamiento del agente estable en los escenarios prioritarios.

**Criterio de salida:**

- El agente responde correctamente a: "Calcula el costo de un viaje a Japón con un presupuesto de $2000".
- El agente no inventa precios ni usa herramientas innecesariamente.
- Las respuestas son en español, claras y con datos verificados de Duffel.

---

### Fase 5 — Pruebas y calidad operativa

**Objetivo:** proteger la estabilidad del comportamiento completo y garantizar que los cambios futuros no introduzcan regresiones.

**Actividades:**

- Verificar cobertura de pruebas para todos los módulos nuevos. Ver `docs/rules/05-testing.md`.
- Asegurar que los tests de `runAgent` cubren el flujo completo con executor inyectado.
- Ejecutar `npm run test`, `npm run lint` y `npm run typecheck` y resolver cualquier error.
- Revisar que no hay tokens reales en ningún test ni fixture. Ver `docs/rules/06-seguridad.md`.
- Documentar cualquier caso de error conocido y cómo el agente lo maneja.

**Entregables:**

- Suite de pruebas completa para todos los módulos del proyecto.
- Calidad en verde: test, lint, typecheck sin errores.

**Criterio de salida:**

- `npm run test` pasa con todos los tests en verde.
- `npm run lint` y `npm run typecheck` sin errores.
- Ningún test llama a `api.duffel.com` ni a OpenRouter de forma real.

---

### Fase 6 — Documentación y cierre

**Objetivo:** dejar el proyecto listo para continuidad por cualquier miembro del equipo.

**Actividades:**

- Actualizar `README.md` con instrucciones de uso reales, requisitos de entorno y límites actuales.
- Verificar que `docs/brief-agent.md`, `docs/architecture.md` y `docs/plan-agent.md` reflejan el estado final.
- Verificar que `.env.example` tiene todos los placeholders necesarios para Duffel y OpenRouter.
- Documentar los escenarios de uso validados y los límites conocidos del test mode de Duffel.
- Definir próximos pasos priorizados sin inflar el alcance actual.

**Entregables:**

- `README.md` actualizado y completo.
- Documentación alineada con lo implementado.
- Lista de próximos pasos priorizados.

**Criterio de salida:**

- Una persona nueva puede ejecutar, entender y extender el agente siguiendo solo el `README.md` y los documentos en `docs/`.
- El DoD de `docs/brief-agent.md` está completamente satisfecho.

---

## 5. Cronograma sugerido

| Semana | Fases |
|---|---|
| Semana 1 | Fase 0 + Fase 1 |
| Semana 2 | Fase 2 |
| Semana 3 | Fase 3 + Fase 4 |
| Semana 4 | Fase 5 + Fase 6 |

> Si hay menos disponibilidad, ejecutar por bloques quincenales manteniendo el orden de dependencias. Las fases 0 y 1 son prerrequisito de todo lo demás.

---

## 6. Definition of Done operativa

Un cambio se acepta cuando:

- El código nuevo tiene al menos un test de happy path y un test de error. Ver `docs/rules/05-testing.md`.
- `npm run test`, `npm run lint` y `npm run typecheck` pasan sin errores.
- El token `DUFFEL_ACCESS_TOKEN` ni `OPENROUTER_API_KEY` aparecen en código, tests, logs ni commits. Ver `docs/rules/06-seguridad.md`.
- El cambio respeta la separación de capas de `docs/architecture.md`.
- La documentación refleja el nuevo estado si el cambio afecta comportamiento, configuración o límites.

---

## 7. Riesgos y mitigaciones

| Riesgo | Mitigación |
|---|---|
| Ofertas de vuelo expiradas (~30 min) antes del cálculo final | Siempre refrescar precio con `GET /air/offers/{id}` en `calculateTripBudget` justo antes del cálculo. |
| Precios de test mode no realistas (Duffel Airways sandbox) | Documentar claramente el límite. No presentar como tarifas reales de mercado. |
| Token `DUFFEL_ACCESS_TOKEN` expuesto en logs o tests | Aplicar `docs/rules/06-seguridad.md` y `docs/rules/07-credenciales.md` en cada cambio. |
| Agente inventa precios o no usa herramientas | Ajustar prompt en Fase 4 y validar con escenarios definidos en Fase 0. |
| Regresiones al agregar herramientas nuevas | Seguir protocolo de extensión de `docs/rules/01-reglas-desarrollo.md`. |
| Herramientas existentes rotas por cambios nuevos | Ejecutar suite completa de tests antes de cerrar cualquier tarea. |
| El agente usa precios del offer request inicial sin refrescar | La herramienta `calculateTripBudget` siempre llama a `getOffer` antes de calcular. Esto es obligatorio. |

---

## 8. Próximos pasos tras completar el plan

1. Evaluar cambio a live token de Duffel si el proyecto evoluciona más allá del demo.
2. Reemplazar `Function(...)` en `calculator.ts` por un parser matemático seguro.
3. Integrar `GET /air/cities` de Duffel para resolución dinámica de códigos IATA.
4. Considerar agregar herramientas de estimación de costos adicionales (hotel, transporte local).
5. Evaluar persistencia de sesión si el agente necesita recordar contexto entre consultas.
6. Definir si el proyecto evoluciona a API REST o mantiene la interfaz por consola.
