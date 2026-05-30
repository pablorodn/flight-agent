# Reglas de desarrollo

## Documentos del proyecto

| Archivo | Propósito |
|---|---|
| `docs/brief-agent.md` | Propósito, límites y DoD |
| `docs/architecture.md` | Estructura técnica y flujo end-to-end |
| `docs/plan-agent.md` | Fases de ejecución y cronograma |
| `docs/rules/01-reglas-desarrollo.md` | Reglas de trabajo y extensión del agente — **este archivo** |
| `docs/rules/05-testing.md` | Reglas de pruebas y criterios de calidad |
| `docs/rules/06-seguridad.md` | Reglas de seguridad y manejo de credenciales |
| `docs/rules/07-credenciales.md` | Checklist de entorno antes de ejecutar |

> Estos documentos son la fuente de verdad del proyecto. No se modifican durante el desarrollo. Ante cualquier duda, se consulta aquí antes de escribir código.

---

## Cuándo aplica

Este documento aplica siempre — en cada tarea, en cada sesión, en cada cambio. No hay excepción.

---

## 1. Antes de escribir cualquier línea de código

- Leer `docs/brief-agent.md` para confirmar que el cambio está dentro del alcance del proyecto.
- Leer `docs/architecture.md` para confirmar en qué capa va el cambio y qué módulo debe modificarse.
- Si el cambio toca variables de entorno, `.env`, el token de Duffel o las credenciales de OpenRouter: leer `docs/rules/07-credenciales.md` y completar su checklist antes de continuar.
- Si el cambio toca seguridad, logs o manejo de datos sensibles: leer `docs/rules/06-seguridad.md`.
- Ningún cambio se implementa sin entender primero su impacto en las capas existentes.

---

## 2. Separación de responsabilidades

Estas reglas son fijas. No se negocian caso a caso.

- `src/index.ts` solo recibe input del usuario y llama a `runAgent`. No contiene lógica de negocio.
- `src/agent/runAgent.ts` coordina la ejecución. No conoce los detalles de herramientas ni del modelo.
- `src/agent/createAgent.ts` es el único punto donde se registran herramientas. No contiene lógica de negocio.
- `src/agent/model.ts` solo crea el modelo. Lee configuración exclusivamente desde `src/config/env.ts`.
- `src/agent/prompt.ts` solo define instrucciones del agente. No referencia herramientas específicas por nombre interno de archivo.
- `src/agent/tools/*` implementa herramientas del agente. Cada tool tiene una sola responsabilidad. Las tools no hacen llamadas HTTP directas — delegan a `src/lib/duffel/`.
- `src/lib/duffel/*` es la capa de acceso a la API de Duffel. No contiene lógica de negocio del agente. No es una herramienta del agente directamente.
- `src/config/env.ts` centraliza y valida todas las variables de entorno. Es el único lugar donde se leen variables de entorno.
- Ningún módulo lee `process.env` directamente. Toda lectura de entorno pasa por `src/config/env.ts`.

---

## 3. Cómo agregar una herramienta nueva al agente

Seguir este protocolo en orden. No saltarse pasos.

1. Crear el archivo de la herramienta en `src/agent/tools/nombreHerramienta.ts`.
2. Definir claramente el input, output y descripción de la herramienta. El agente usa la descripción para decidir cuándo invocarla — debe ser precisa y en español.
3. Si la herramienta necesita acceso a una API externa, crear la lógica de acceso en `src/lib/` (no en la herramienta directamente).
4. Registrar la herramienta en `src/agent/createAgent.ts`. Este es el único punto de registro.
5. Escribir tests con mocks antes de integrar la herramienta al agente. Ver `docs/rules/05-testing.md`.
6. Verificar que las herramientas existentes siguen funcionando. Ejecutar `npm run test`.
7. Si la herramienta requiere nuevas variables de entorno: actualizar `src/config/env.ts`, `.env.example` y seguir `docs/rules/07-credenciales.md`.
8. Actualizar `src/agent/prompt.ts` para incluir instrucciones sobre cuándo usar la nueva herramienta.

---

## 4. Cómo agregar una integración externa nueva

1. Crear la carpeta de integración en `src/lib/nombreServicio/`.
2. Separar en archivos distintos: cliente base, funciones de acceso y tipos.
3. Toda lectura de credenciales o tokens pasa por `src/config/env.ts`. Nunca leer `process.env` directamente.
4. Centralizar los headers de autenticación en el cliente base del servicio.
5. Nunca loguear tokens, credenciales ni headers de autenticación. Ver `docs/rules/06-seguridad.md`.
6. Escribir tests con mocks para todos los módulos de la integración. Ver `docs/rules/05-testing.md`.

---

## 5. Reglas específicas para la integración Duffel

- Toda llamada HTTP a Duffel pasa por `src/lib/duffel/client.ts`. Ninguna herramienta llama a `api.duffel.com` directamente.
- Los headers requeridos por Duffel (`Authorization`, `Duffel-Version`, `Accept`, `Content-Type`, `Accept-Encoding: gzip`) se gestionan exclusivamente en `src/lib/duffel/client.ts`.
- `calculateTripBudget` siempre llama a `getOffer` para refrescar el precio antes de calcular el presupuesto. Nunca usar el precio del offer request inicial directamente en el cálculo final.
- Las ofertas expiran aproximadamente a los 30 minutos. El refresco con `GET /air/offers/{id}` es obligatorio, no opcional.
- Duffel API nunca se llama desde frontend. Solo desde la capa `src/lib/duffel/`. Ver `docs/rules/06-seguridad.md`.

---

## 6. Qué está prohibido

- Agregar lógica de negocio en `src/index.ts` o `src/agent/model.ts`.
- Leer `process.env` fuera de `src/config/env.ts`.
- Registrar herramientas en otro lugar que no sea `src/agent/createAgent.ts`.
- Mezclar responsabilidades entre la capa de herramientas (`src/agent/tools/`) y la capa de integración (`src/lib/`).
- Llamar directamente a APIs externas desde las herramientas del agente. Las herramientas delegan a `src/lib/`.
- Usar el precio de una oferta de Duffel sin haberla refrescado con `GET /air/offers/{id}` antes del cálculo final.
- Introducir dependencias nuevas sin justificación funcional explícita.
- Agregar componentes que no aporten al objetivo definido en `docs/brief-agent.md`.
- Saltarse el protocolo de extensión de herramientas definido en la sección 3.

---

## 7. Reglas de cambios y commits

- Cada cambio debe poder ejecutarse, probarse y explicarse de forma independiente.
- Ningún commit con tests en rojo. Ver `docs/rules/05-testing.md`.
- Ningún commit con `DUFFEL_ACCESS_TOKEN` ni `OPENROUTER_API_KEY` reales en ningún archivo. Ver `docs/rules/06-seguridad.md`.
- Antes de hacer commit: ejecutar `npm run test`, `npm run lint` y `npm run typecheck`.
- Si un cambio afecta el comportamiento del agente, la configuración o los límites del proyecto: actualizar la documentación correspondiente.
- Los archivos en `docs/rules/` no se modifican durante el desarrollo. Son la constitución del proyecto.

---

## 8. Reglas de extensión del prompt

- `src/agent/prompt.ts` define el comportamiento general del agente: idioma, tono, cuándo usar herramientas.
- Los cambios al prompt deben validarse con los escenarios de uso definidos en `docs/plan-agent.md` Fase 0.
- El prompt no debe hacer referencia a nombres internos de archivos ni rutas del proyecto.
- Si se agrega una herramienta nueva, el prompt debe actualizarse para incluir instrucciones sobre cuándo usarla.

---

## 9. Idioma y tono del agente

- El agente responde siempre en español.
- Las respuestas son claras, breves y directas.
- El agente explica brevemente qué hizo y por qué usó una herramienta.
- El agente no inventa datos ni precios. Si no tiene información suficiente, lo dice y solicita los datos faltantes.
- El agente usa herramientas solo cuando realmente aportan valor a la respuesta.
- Cuando informa precios de vuelos del test mode de Duffel, no los presenta como tarifas definitivas de mercado.
