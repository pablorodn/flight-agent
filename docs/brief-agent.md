# Brief del Agente de Viajes

## Documentos del proyecto

| Archivo | Propósito |
|---|---|
| `docs/brief-agent.md` | Propósito, límites y DoD — **este archivo** |
| `docs/architecture.md` | Estructura técnica y flujo end-to-end |
| `docs/plan-agent.md` | Fases de ejecución y cronograma |
| `docs/rules/01-reglas-desarrollo.md` | Reglas de trabajo y extensión del agente |
| `docs/rules/05-testing.md` | Reglas de pruebas y criterios de calidad |
| `docs/rules/06-seguridad.md` | Reglas de seguridad y manejo de credenciales |
| `docs/rules/07-credenciales.md` | Checklist de entorno antes de ejecutar |

> Estos documentos son la fuente de verdad del proyecto. No se modifican durante el desarrollo. Ante cualquier duda, se consulta aquí antes de escribir código.

---

## 1. Título del proyecto

Agente inteligente de evaluación de viajes con integración de vuelos reales mediante Duffel API.

---

## 2. Propósito

Este proyecto construye un agente autónomo en español capaz de recibir una consulta de viaje en lenguaje natural, buscar vuelos reales a través de la API de Duffel, confirmar precios e impuestos, y evaluar matemáticamente si el viaje cabe dentro del presupuesto del usuario.

El valor del proyecto es doble:

- **Educativo:** demuestra de forma concreta cómo un agente moderno razona, selecciona herramientas, consulta APIs externas y sintetiza una respuesta fundamentada en datos reales.
- **Funcional:** el flujo completo — desde la intención del usuario hasta la respuesta con números verificados — es ejecutable, testeable y extensible.

El agente no es un buscador de vuelos. Es un sistema que razona sobre datos de vuelos para responder una pregunta de presupuesto.

---

## 3. Contexto

El proyecto parte de una base funcional existente: un agente didáctico con herramientas de cálculo y hora actual. Sobre esa base se incorpora una nueva capacidad: integración con la API de Duffel para búsqueda y confirmación de precios de vuelos.

La integración usa el entorno de test mode de Duffel. Los tokens de prueba tienen el prefijo `duffel_test_` y permiten operar contra la aerolínea sandbox Duffel Airways (código IATA: `ZZ`). Los datos son suficientes para demostrar el flujo autónomo del agente. No se afirma que los precios sean tarifas reales de mercado mientras se use test mode.

La autenticación con Duffel es un Bearer token fijo — no requiere OAuth2, no requiere renovación, no requiere cacheo. El token se lee desde variables de entorno y se envía en el header `Authorization` de cada request. Las credenciales nunca se exponen en código, logs ni commits. Ver `docs/rules/07-credenciales.md` para el checklist de entorno y `docs/rules/06-seguridad.md` para las reglas de seguridad.

---

## 4. Caso de uso principal

El usuario escribe en consola:

> "Calcula el costo de un viaje a Japón con un presupuesto de $2000"

El agente:

1. Interpreta la intención y extrae parámetros: destino, presupuesto, moneda.
2. Solicita al usuario los datos faltantes si los necesita: origen, fechas, número de pasajeros.
3. Mapea el destino a código IATA (Japón → `TYO` / `NRT` / `HND`).
4. Busca vuelos disponibles usando `POST /air/offer_requests` de Duffel con `return_offers=true`.
5. Selecciona la oferta más barata del resultado.
6. Refresca la oferta seleccionada usando `GET /air/offers/{id}` para obtener precio actualizado.
7. Usa la herramienta de cálculo para sumar costos adicionales estimados al precio del vuelo.
8. Responde en español si el viaje cabe en el presupuesto, cuánto cuesta el vuelo confirmado y cuánto presupuesto queda o falta.

---

## 5. Stack y herramientas

- **Lenguaje:** TypeScript sobre Node.js moderno (≥ 20), módulos ESM.
- **Agente:** LangChain para composición, orquestación y ejecución de herramientas.
- **Modelo de lenguaje:** OpenRouter (compatible con API de OpenAI).
- **API de vuelos:** Duffel API v2 — `POST /air/offer_requests` y `GET /air/offers/{id}`.
- **Autenticación Duffel:** Bearer token fijo. Sin OAuth2. Sin renovación.
- **Validación de entorno:** Zod sobre variables de entorno centralizadas en `src/config/env.ts`.
- **Pruebas:** Vitest con mocks para Duffel y OpenRouter.
- **Calidad:** ESLint + TypeScript strict mode.

---

## 6. Herramientas del agente

| Herramienta | Archivo | Propósito |
|---|---|---|
| `calculator` | `src/agent/tools/calculator.ts` | Operaciones matemáticas simples |
| `current_time` | `src/agent/tools/currentTime.ts` | Hora actual en es-CO |
| `search_flights` | `src/agent/tools/searchFlights.ts` | Busca vuelos vía Duffel |
| `calculate_trip_budget` | `src/agent/tools/calculateTripBudget.ts` | Refresca precio y evalúa presupuesto |

La librería de integración con Duffel vive en `src/lib/duffel/` y no es una herramienta del agente directamente — es la capa de acceso que las herramientas invocan. Ver `docs/architecture.md` para el detalle de capas.

---

## 7. Restricciones

- El agente responde siempre en español, con claridad y brevedad.
- No se usan herramientas si no aportan valor real a la respuesta.
- No se agrega complejidad sin justificación funcional explícita.
- Ningún cambio rompe la ejecución por consola ni las pruebas existentes.
- El token `DUFFEL_ACCESS_TOKEN` no aparece en código, logs, tests ni commits. Ver `docs/rules/06-seguridad.md`.
- El entorno de test mode de Duffel no se presenta como tarifas reales de mercado.
- Las ofertas de vuelo expiran (aproximadamente 30 minutos). El agente debe usar precios frescos.
- Duffel API nunca se llama desde frontend. Solo desde backend. Ver `docs/rules/06-seguridad.md`.
- Toda extensión del agente sigue el protocolo definido en `docs/rules/01-reglas-desarrollo.md`.

---

## 8. Definition of Done (DoD)

El trabajo se considera terminado cuando:

- El agente recibe una consulta de viaje y responde con el precio de vuelo confirmado y la evaluación del presupuesto.
- El flujo de Duffel funciona en test mode: búsqueda de ofertas y refresco de precio.
- La herramienta de cálculo integra correctamente el precio del vuelo con costos adicionales.
- Todas las pruebas pasan sin errores. Duffel y OpenRouter están mockeados en tests. Ver `docs/rules/05-testing.md`.
- Las variables de entorno están validadas y documentadas. Ver `docs/rules/07-credenciales.md`.
- El token `DUFFEL_ACCESS_TOKEN` no aparece en código, logs ni historial de git. Ver `docs/rules/06-seguridad.md`.
- La documentación refleja el estado real del proyecto.
- Una persona nueva puede ejecutar, entender y extender el agente siguiendo `docs/architecture.md` y `docs/plan-agent.md`.
