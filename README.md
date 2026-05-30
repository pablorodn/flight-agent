# Agente de viajes — 10X Builders

Agente autónomo en español que recibe consultas de viaje en lenguaje natural, busca vuelos reales con la API de Duffel, refresca el precio de la oferta seleccionada y evalúa si el viaje cabe en el presupuesto del usuario.

## Requisitos

- Node.js ≥ 20
- npm ≥ 10
- Cuenta en [OpenRouter](https://openrouter.ai) con API key activo
- Cuenta en [Duffel](https://duffel.com) con access token de test mode

## Configuración del entorno

Crea un archivo `.env.local` en la raíz del proyecto. **Este archivo nunca se commitea** — ya está incluido en `.gitignore`.

```
OPENROUTER_API_KEY=tu_api_key_de_openrouter
DUFFEL_ACCESS_TOKEN=duffel_test_xxxxxxxxxxxxxxxxx
```

El token de Duffel en test mode empieza siempre por `duffel_test_`. Para obtenerlo: Dashboard de Duffel → Developers → Access tokens → crear token con scope Read and Write.

El resto de variables tienen valores por defecto. Consulta `.env.example` para ver la estructura completa con todos los placeholders.

## Instalación

```bash
npm ci
```

## Ejecución

```bash
npm run dev
```

Con una consulta real:

```bash
npm run dev -- "Calcula el costo de un viaje a Japón desde Bogotá con un presupuesto de \$2000, fechas 2026-09-10 al 2026-09-24"
```

El agente buscará vuelos, confirmará el precio actualizado y responderá en español indicando si el viaje cabe en el presupuesto, cuánto cuesta y cuánto saldo queda o falta.

Si faltan datos obligatorios (origen o fechas), el agente los solicitará antes de buscar.

## Tests

```bash
npm run test        # ejecuta todos los tests con Vitest (sin llamadas reales a APIs)
npm run lint        # ESLint
npm run typecheck   # TypeScript sin emitir build
```

Todos los tests usan mocks para Duffel y OpenRouter. No se necesitan credenciales reales para ejecutarlos.

## Arquitectura

El proyecto está organizado en capas con responsabilidades claras. Ver `docs/architecture.md` para el flujo end-to-end completo y las decisiones de diseño.

Resumen de capas:

| Capa | Archivo(s) | Responsabilidad |
|---|---|---|
| Entrada | `src/index.ts` | Recibe input desde consola |
| Ejecución | `src/agent/runAgent.ts` | Coordina el proceso, executor inyectable para tests |
| Composición | `src/agent/createAgent.ts` | Único punto de registro de herramientas |
| Herramientas | `src/agent/tools/` | `calculator`, `currentTime`, `searchFlights`, `calculateTripBudget` |
| Integración Duffel | `src/lib/duffel/` | Client HTTP, createOfferRequest, getOffer, types |
| Configuración | `src/config/env.ts` | Única fuente de variables de entorno, validadas con Zod |

## Límites actuales

- Usa el entorno de test mode de Duffel con la aerolínea sandbox Duffel Airways (código IATA: `ZZ`). Los precios no son tarifas reales de mercado.
- No realiza reservas ni compras de vuelos.
- Sin interfaz web — solo consola.
- Sin memoria entre sesiones — cada ejecución es independiente.
- La herramienta `calculator` usa `Function(...)` — no apta para input externo no validado en producción.

## Próximos pasos

1. Reemplazar `Function(...)` en `calculator.ts` por un parser matemático seguro.
2. Integrar `GET /air/cities` de Duffel para resolución dinámica de códigos IATA en lugar de la lista estática del prompt.
3. Agregar herramientas de estimación de costos adicionales (hotel, transporte local).
4. Evaluar persistencia de sesión si el agente necesita recordar contexto entre consultas.
5. Evaluar migración a live token de Duffel si el proyecto evoluciona a producción.
