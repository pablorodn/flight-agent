# Checklist de credenciales y entorno

## Documentos del proyecto

| Archivo | Propósito |
|---|---|
| `docs/brief-agent.md` | Propósito, límites y DoD |
| `docs/architecture.md` | Estructura técnica y flujo end-to-end |
| `docs/plan-agent.md` | Fases de ejecución y cronograma |
| `docs/rules/01-reglas-desarrollo.md` | Reglas de trabajo y extensión del agente |
| `docs/rules/05-testing.md` | Reglas de pruebas y criterios de calidad |
| `docs/rules/06-seguridad.md` | Reglas de seguridad y manejo de credenciales |
| `docs/rules/07-credenciales.md` | Checklist de entorno antes de ejecutar — **este archivo** |

> Estos documentos son la fuente de verdad del proyecto. No se modifican durante el desarrollo. Ante cualquier duda, se consulta aquí antes de escribir código.

---

## Cuándo aplica

Leer y completar este checklist antes de continuar el desarrollo cuando cualquiera de estas condiciones aplique:

- Se va a crear o editar `.env.local` o `.env.production`.
- Se va a implementar o modificar `src/config/env.ts`.
- Se va a implementar o modificar cualquier archivo en `src/lib/duffel/`.
- Se va a implementar o modificar `src/agent/model.ts`.
- Se va a implementar o modificar cualquier herramienta que acceda a una API externa.
- Se menciona `DUFFEL_ACCESS_TOKEN`, `OPENROUTER_API_KEY` o cualquier otra credencial.
- Se va a ejecutar el agente por primera vez en un entorno nuevo.
- Se va a correr los tests por primera vez en un entorno nuevo.

No continuar con la implementación hasta completar el checklist correspondiente a la situación.

---

## 1. Checklist de entorno local (primera vez o entorno nuevo)

### Credenciales OpenRouter
- [ ] Tengo una cuenta activa en [openrouter.ai](https://openrouter.ai).
- [ ] Tengo un API key válido de OpenRouter.
- [ ] El API key está en `.env.local` como `OPENROUTER_API_KEY=valor_real`.
- [ ] El API key no está en ningún archivo versionado en git.

### Credenciales Duffel
- [ ] Tengo una cuenta activa en [duffel.com](https://duffel.com).
- [ ] Fui a Dashboard → Developers → Access tokens y generé un token de test mode.
- [ ] El token tiene el prefijo `duffel_test_` — esto confirma que es test mode.
- [ ] El token está en `.env.local` como `DUFFEL_ACCESS_TOKEN=duffel_test_xxxxxxxxxxxxxxxxx`.
- [ ] El token no está en ningún archivo versionado en git.

### Archivo `.env.local`
- [ ] El archivo `.env.local` existe en la raíz del proyecto.
- [ ] El archivo `.env.local` está en `.gitignore` y no será commiteado.
- [ ] El archivo contiene todas las variables requeridas (ver sección 3).
- [ ] El archivo `.env.example` en el repo tiene placeholders seguros sin valores reales.

### Validación
- [ ] `npm run typecheck` pasa sin errores.
- [ ] `npm run test` pasa sin errores (los tests usan mocks, no credenciales reales).
- [ ] `npm run dev` arranca correctamente con las credenciales del `.env.local`.

---

## 2. Checklist antes de cada ejecución del agente

- [ ] `.env.local` tiene el valor real de `OPENROUTER_API_KEY`.
- [ ] `.env.local` tiene el valor real de `DUFFEL_ACCESS_TOKEN` con prefijo `duffel_test_`.
- [ ] No hay credenciales reales hardcodeadas en ningún archivo de código.

---

## 3. Variables de entorno requeridas

### `.env.local` — estructura completa

```
# OpenRouter
OPENROUTER_API_KEY=tu_api_key_de_openrouter
OPENROUTER_MODEL=openai/gpt-4o-mini
OPENROUTER_BASE_URL=https://openrouter.ai/api/v1
OPENROUTER_TEMPERATURE=0
OPENROUTER_HTTP_REFERER=               # opcional
OPENROUTER_APP_TITLE=                  # opcional

# Duffel
DUFFEL_ACCESS_TOKEN=duffel_test_xxxxxxxxxxxxxxxxx
DUFFEL_BASE_URL=https://api.duffel.com
DUFFEL_API_VERSION=v2
```

### Variables requeridas (el sistema no arranca sin estas)

| Variable | Descripción |
|---|---|
| `OPENROUTER_API_KEY` | API key de OpenRouter. Obtener en openrouter.ai. |
| `DUFFEL_ACCESS_TOKEN` | Access token de Duffel. Obtener en Dashboard → Developers → Access tokens. El token de test mode empieza por `duffel_test_`. |

### Variables con valor por defecto (opcionales en `.env.local`)

| Variable | Default | Descripción |
|---|---|---|
| `OPENROUTER_MODEL` | `openai/gpt-4o-mini` | Modelo de lenguaje a usar. |
| `OPENROUTER_BASE_URL` | `https://openrouter.ai/api/v1` | Endpoint base de OpenRouter. |
| `OPENROUTER_TEMPERATURE` | `0` | Temperatura del modelo. |
| `DUFFEL_BASE_URL` | `https://api.duffel.com` | Endpoint base de Duffel. El mismo para test y live mode — la diferencia está en el token. |
| `DUFFEL_API_VERSION` | `v2` | Versión de la API de Duffel. |

---

## 4. Cómo obtener el token de Duffel

1. Ir a [duffel.com](https://duffel.com) e iniciar sesión.
2. Ir al Dashboard.
3. Navegar a Developers → Access tokens.
4. Crear un nuevo token con scope Read and Write.
5. Copiar el token generado — empieza por `duffel_test_` si es test mode.
6. Pegarlo en `.env.local` como `DUFFEL_ACCESS_TOKEN=duffel_test_xxxxxxxxxxxxxxxxx`.
7. Nunca pegarlo en código fuente.

A diferencia de OAuth2, el token de Duffel no expira automáticamente cada 30 minutos. Sin embargo, las **ofertas de vuelo** obtenidas sí expiran (aproximadamente 30 minutos desde su creación). Por eso `calculateTripBudget` siempre refresca el precio con `GET /air/offers/{id}` antes de calcular.

---

## 5. Errores comunes de configuración

| Error | Causa probable | Solución |
|---|---|---|
| `Missing DUFFEL_ACCESS_TOKEN` | Variable no está en `.env.local` | Agregar el token con el valor real |
| `Missing OPENROUTER_API_KEY` | Variable no está en `.env.local` | Agregar la variable con el valor real |
| `401 Unauthorized` en Duffel | Token inválido, revocado o de entorno equivocado | Verificar el token en Dashboard → Developers → Access tokens |
| `401` con token live en test mode | Se está usando un token `duffel_live_` contra recursos de test | Usar el token `duffel_test_` en desarrollo |
| `Oferta no encontrada o expirada` | Se intentó refrescar una oferta que ya expiró (~30 min) | Repetir la búsqueda con `createOfferRequest` para obtener ofertas frescas |
| `422 Unprocessable Entity` en Duffel | Parámetros de búsqueda inválidos (fechas en el pasado, IATA incorrecto) | Verificar que las fechas son futuras y los códigos IATA son válidos |

---

## 6. Seguridad al manejar credenciales

Ver `docs/rules/06-seguridad.md` para las reglas completas. Resumen crítico:

- Nunca commitear `.env.local` ni `.env.production`.
- Nunca hardcodear `DUFFEL_ACCESS_TOKEN` ni `OPENROUTER_API_KEY` en código.
- Si se expone un token accidentalmente: rotarlo de inmediato en el Dashboard de Duffel o en el portal de OpenRouter, y limpiar el historial de git.
- `.env.example` solo tiene placeholders — nunca valores reales.

---

## 7. Migración a live mode de Duffel

Cuando el proyecto esté listo para operar con datos y tarifas reales:

1. Ir a Dashboard → Developers → Access tokens en Duffel.
2. Generar un token de live mode — empezará por `duffel_live_`.
3. Configurarlo en `.env.production` como `DUFFEL_ACCESS_TOKEN=duffel_live_xxxxxxxxxxxxxxxxx`.
4. `DUFFEL_BASE_URL` no cambia — sigue siendo `https://api.duffel.com`. La diferencia entre entornos está en el token, no en la URL base.
5. Nunca mezclar tokens de test y live en el mismo archivo de entorno.
6. Revisar los [términos de uso y precios de Duffel](https://duffel.com) antes de operar en live mode.
