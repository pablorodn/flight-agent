# Reglas de seguridad

## Documentos del proyecto

| Archivo | Propósito |
|---|---|
| `docs/brief-agent.md` | Propósito, límites y DoD |
| `docs/architecture.md` | Estructura técnica y flujo end-to-end |
| `docs/plan-agent.md` | Fases de ejecución y cronograma |
| `docs/rules/01-reglas-desarrollo.md` | Reglas de trabajo y extensión del agente |
| `docs/rules/05-testing.md` | Reglas de pruebas y criterios de calidad |
| `docs/rules/06-seguridad.md` | Reglas de seguridad y manejo de credenciales — **este archivo** |
| `docs/rules/07-credenciales.md` | Checklist de entorno antes de ejecutar |

> Estos documentos son la fuente de verdad del proyecto. No se modifican durante el desarrollo. Ante cualquier duda, se consulta aquí antes de escribir código.

---

## Cuándo aplica

Este documento aplica en todos los archivos del proyecto, en todo momento, sin excepción. No hay contexto — educativo, de prueba o de demo — que exima de cumplir estas reglas.

---

## 1. Token de Duffel — qué nunca se hace

- Nunca hardcodear `DUFFEL_ACCESS_TOKEN` en código fuente, tests, fixtures, documentación ni ejemplos.
- Nunca commitear archivos `.env`, `.env.local` ni `.env.production`. Están en `.gitignore`.
- Nunca loguear el valor de `DUFFEL_ACCESS_TOKEN` en ningún módulo, ni siquiera en modo debug.
- Nunca retornar el token en respuestas al usuario ni en salidas de consola.
- Nunca exponer el token en mensajes de error, stack traces ni logs de diagnóstico.
- El archivo `.env.example` contiene solo el placeholder `DUFFEL_ACCESS_TOKEN=duffel_test_xxxxxxxxxxxxxxxxx`. Nunca el valor real.
- Duffel API nunca se llama desde frontend. El token solo existe en backend. Toda llamada a `api.duffel.com` se hace desde `src/lib/duffel/`.

Para el checklist de configuración segura del entorno, ver `docs/rules/07-credenciales.md`.

---

## 2. Credenciales de OpenRouter — qué nunca se hace

- Nunca hardcodear `OPENROUTER_API_KEY` en código fuente, tests, fixtures ni documentación.
- Nunca loguear ni retornar el valor de `OPENROUTER_API_KEY`.
- Nunca exponer la clave en mensajes de error ni stack traces.
- El archivo `.env.example` contiene solo el placeholder `OPENROUTER_API_KEY=your_openrouter_api_key_here`. Nunca el valor real.

---

## 3. Logs — qué nunca se loguea

- El valor de `DUFFEL_ACCESS_TOKEN`.
- El valor de `OPENROUTER_API_KEY`.
- Los headers de autenticación de cualquier request HTTP.
- Datos personales del usuario: nombre completo, email, teléfono, número de pasaporte.
- Respuestas completas de Duffel que contengan datos sensibles de pasajeros o reservas.
- Stack traces con configuración interna en entornos no locales.

Lo que sí puede aparecer en logs: origen y destino IATA, fecha de búsqueda, resultado booleano de la evaluación de presupuesto, nombre de la herramienta invocada.

---

## 4. Código — reglas de implementación

- Ningún módulo lee `process.env` directamente. Toda lectura de variables de entorno pasa exclusivamente por `src/config/env.ts`. Ver `docs/rules/01-reglas-desarrollo.md`.
- Los headers de autenticación de Duffel (`Authorization: Bearer <token>`) se construyen exclusivamente en `src/lib/duffel/client.ts`. Ningún otro módulo los manipula.
- `debug=true` o cualquier modo de diagnóstico ampliado solo puede usarse en entorno local de desarrollo.
- La herramienta `calculator.ts` usa `Function(...)` — no apta para input no controlado en producción. No exponer a input externo no validado hasta reemplazarla por un evaluador seguro.
- Ninguna respuesta del agente al usuario incluye tokens, claves de API ni rutas internas del sistema.

---

## 5. Tests — reglas de seguridad

- Ningún test usa el token real de Duffel ni las credenciales reales de OpenRouter.
- Los tests usan valores ficticios controlados: `"duffel_test_mock_token"`, `"off_mock_0000"`, `"your_openrouter_key"`.
- Ningún test llama a `api.duffel.com` ni a `openrouter.ai`. Todas las integraciones se mockean.
- Los archivos de test no contienen IDs reales de ofertas, reservas ni pasajeros.

Ver `docs/rules/05-testing.md` para las reglas completas de testing.

---

## 6. Git — reglas de commits

- Antes de cada commit: verificar que ningún archivo contiene el token real de Duffel ni credenciales reales de OpenRouter.
- Los archivos `.env`, `.env.local` y `.env.production` están en `.gitignore` y nunca se commitean.
- Si accidentalmente se commitea un token: rotarlo inmediatamente desde el Dashboard de Duffel (Developers → Access tokens) o desde el portal de OpenRouter, y limpiar el historial de git.
- El archivo `.env.example` se versiona con placeholders seguros y sin valores reales.

---

## 7. Distinción entre test mode y live mode de Duffel

- Los tokens de test mode tienen el prefijo `duffel_test_`. Los tokens de live mode tienen el prefijo `duffel_live_`.
- En test mode, Duffel opera con la aerolínea sandbox Duffel Airways (IATA: `ZZ`). Los precios no son tarifas reales de mercado.
- No presentar resultados del test mode como precios reales definitivos al usuario.
- No mezclar tokens de test y live en el mismo entorno.
- Si se migra a live mode, obtener nuevas credenciales y configurarlas en `.env.production` exclusivamente.

---

## 8. Checklist de seguridad antes de hacer commit

- [ ] Ningún archivo del commit contiene `DUFFEL_ACCESS_TOKEN` con valor real.
- [ ] Ningún archivo del commit contiene `OPENROUTER_API_KEY` con valor real.
- [ ] Los archivos `.env`, `.env.local` y `.env.production` no están en el commit.
- [ ] Ningún test llama a `api.duffel.com` ni a OpenRouter de forma real.
- [ ] Ningún log ni salida de consola imprime el token de Duffel ni credenciales de OpenRouter.
- [ ] `.env.example` solo tiene placeholders.
- [ ] Los headers de autenticación de Duffel solo se construyen en `src/lib/duffel/client.ts`.
