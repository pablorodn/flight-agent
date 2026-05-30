# Reglas de testing

## Documentos del proyecto

| Archivo | Propósito |
|---|---|
| `docs/brief-agent.md` | Propósito, límites y DoD |
| `docs/architecture.md` | Estructura técnica y flujo end-to-end |
| `docs/plan-agent.md` | Fases de ejecución y cronograma |
| `docs/rules/01-reglas-desarrollo.md` | Reglas de trabajo y extensión del agente |
| `docs/rules/05-testing.md` | Reglas de pruebas y criterios de calidad — **este archivo** |
| `docs/rules/06-seguridad.md` | Reglas de seguridad y manejo de credenciales |
| `docs/rules/07-credenciales.md` | Checklist de entorno antes de ejecutar |

> Estos documentos son la fuente de verdad del proyecto. No se modifican durante el desarrollo. Ante cualquier duda, se consulta aquí antes de escribir código.

---

## Cuándo aplica

Este documento aplica antes de marcar cualquier tarea como completada y antes de hacer cualquier commit.

---

## 1. Regla principal

Ninguna tarea se considera terminada sin al menos un test en verde que cubra el comportamiento nuevo o modificado.

Antes de correr los tests, verificar que el checklist de `docs/rules/07-credenciales.md` está completo para el entorno local.

---

## 2. Qué se mockea siempre

Los tests nunca llaman a servicios reales. Las siguientes integraciones se mockean en todos los tests sin excepción:

- **Duffel API:** mockear `src/lib/duffel/client.ts`, `src/lib/duffel/createOfferRequest.ts` y `src/lib/duffel/getOffer.ts`. Los tests nunca llaman a `api.duffel.com`.
- **OpenRouter / LangChain:** mockear el executor del agente en `src/agent/runAgent.ts` usando el executor inyectable. Los tests nunca llaman al modelo de lenguaje real.
- **Variables de entorno:** usar valores de prueba controlados. Nunca el token real de Duffel ni las credenciales reales de OpenRouter. Ver `docs/rules/06-seguridad.md`.

---

## 3. Cobertura mínima requerida por módulo

### `src/lib/duffel/client.ts`
- Happy path: el cliente construye correctamente los headers requeridos por Duffel (`Authorization`, `Duffel-Version`, `Accept`, `Content-Type`, `Accept-Encoding`).
- Error controlado cuando `DUFFEL_ACCESS_TOKEN` no está presente.

### `src/lib/duffel/createOfferRequest.ts`
- Happy path: búsqueda exitosa devuelve array de ofertas ordenadas por precio ascendente.
- Caso de ida y vuelta: construye correctamente 2 slices.
- Caso de solo ida: construye correctamente 1 slice.
- Error controlado cuando Duffel devuelve error HTTP.
- Error controlado cuando no hay ofertas disponibles.

### `src/lib/duffel/getOffer.ts`
- Happy path: refresco exitoso devuelve precio actualizado, impuestos y `expires_at`.
- Error controlado cuando Duffel devuelve error HTTP.
- Error controlado cuando el ID de oferta no existe.

### `src/agent/tools/searchFlights.ts`
- Happy path: la herramienta invoca `createOfferRequest` con los parámetros correctos y devuelve la oferta más barata al agente.
- Error controlado cuando la búsqueda falla.
- Error controlado cuando los parámetros de entrada son inválidos o incompletos.

### `src/agent/tools/calculateTripBudget.ts`
- Happy path: refresca precio con `getOffer`, suma costos adicionales y evalúa presupuesto correctamente.
- Caso donde el viaje cabe en el presupuesto: `fitsBudget = true`, `remainingBudget > 0`.
- Caso donde el viaje no cabe en el presupuesto: `fitsBudget = false`, `remainingBudget < 0`.
- Verificar que siempre llama a `getOffer` antes de calcular — nunca usa el precio del offer request directamente.
- Error controlado cuando el refresco de precio falla.

### `src/agent/tools/calculator.ts`
- Happy path: operaciones matemáticas simples.
- Error controlado ante expresiones inválidas.

### `src/agent/tools/currentTime.ts`
- Happy path: devuelve hora en formato correcto.

### `src/agent/runAgent.ts`
- Happy path con executor inyectado: el agente responde correctamente.
- Error controlado cuando el executor falla.

### `src/config/env.ts`
- Arranca correctamente con todas las variables requeridas presentes.
- Falla con mensaje claro si falta `OPENROUTER_API_KEY`.
- Falla con mensaje claro si falta `DUFFEL_ACCESS_TOKEN`.

---

## 4. Estructura de los tests

- Todo módulo nuevo tiene su archivo de test en `tests/`.
- Los tests de integración Duffel van en `tests/duffel/`.
- Cada archivo de test sigue el patrón: `nombreModulo.test.ts`.
- Todo test tiene al menos un caso de happy path y al menos un caso de error.
- Los nombres de los tests describen el comportamiento esperado, no el nombre del método.

---

## 5. Comandos de calidad

Ejecutar en este orden antes de hacer commit:

```bash
npm run test        # todos los tests deben pasar
npm run lint        # sin errores de linting
npm run typecheck   # sin errores de tipos
```

Ningún commit con alguno de estos comandos en rojo.

---

## 6. Qué nunca debe aparecer en los tests

- El token real de Duffel (`DUFFEL_ACCESS_TOKEN` con valor real — prefijo `duffel_test_` o `duffel_live_`).
- API keys reales de OpenRouter.
- IDs reales de ofertas, reservas o pasajeros.
- Llamadas HTTP reales a `api.duffel.com` u `openrouter.ai`.

En los tests, usar siempre valores ficticios controlados como `"duffel_test_mock_token"` o `"off_mock_0000"`.

Ver `docs/rules/06-seguridad.md` para las reglas completas de seguridad.

---

## 7. Tests del agente

Los tests del agente verifican comportamiento, no implementación interna:

- El agente no inventa precios ni datos de vuelos.
- El agente solicita datos faltantes al usuario si los necesita (origen, fechas, número de pasajeros).
- El agente responde en español.
- El agente usa herramientas solo cuando la consulta lo requiere.
- El agente maneja correctamente el caso en que el viaje no cabe en el presupuesto.
- El agente maneja correctamente el caso en que no hay vuelos disponibles.
- El agente no presenta precios del test mode de Duffel como tarifas definitivas de mercado.

---

## 8. Antes de cerrar cualquier tarea

Checklist de cierre:

- [ ] Hay al menos un test de happy path para el comportamiento nuevo.
- [ ] Hay al menos un test de error para el comportamiento nuevo.
- [ ] `npm run test` pasa en verde.
- [ ] `npm run lint` pasa sin errores.
- [ ] `npm run typecheck` pasa sin errores.
- [ ] Ningún test contiene el token real de Duffel ni credenciales reales de OpenRouter.
- [ ] Ningún test llama a `api.duffel.com` ni a OpenRouter de forma real.
- [ ] Si el cambio afecta comportamiento o configuración, la documentación está actualizada.
