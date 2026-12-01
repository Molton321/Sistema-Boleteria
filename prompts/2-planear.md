# Prompt 2 — Fase 2: Planear (`plan.md`)

## Entradas obligatorias
Lee únicamente:
1. `AGENTS.md`
2. `docs/arquitectura.md`
3. `specs/<NNN-nombre>/spec.md` (debe estar aprobado y **sin marcas `[NECESITA ACLARACIÓN]`**)
4. Los ADRs aplicables en `docs/adr/`
5. `docs/vistas/01-logica.md`, `docs/vistas/03-desarrollo.md` y, cuando existan, `02-procesos.md` y los diagramas en `docs/diagramas/secuencias/`

## Tarea
Crea `specs/<NNN-nombre>/plan.md` detallando **cómo** se construirá la funcionalidad respetando la arquitectura documentada:
1. **Traza y ADRs aplicables:** lista explícita de IDs de `CU`, `EAC`, `RT`/`RN` y `ADR-0XX` existentes.
2. **Componentes por capa (según `03-desarrollo.md`):**
   - `hexagono/dominio/` (entidades, políticas y errores de dominio).
   - `hexagono/puertos/entrada/` (interfaz del caso de uso y DTOs simples).
   - `hexagono/puertos/salida/` (interfaces necesarias).
   - `hexagono/aplicacion/` (servicio de caso de uso).
   - `adaptadores/entrada/` (rutas/controlador REST, webhooks o CLI).
   - `adaptadores/salida/` (repositorios PostgreSQL, pasarela, mensajería, SIA, reloj, QR, JWT).
   - `composicion/` (`main.ts` y `.env`) y pantallas mínimas en `src/frontend/`.
3. **Flujo de ejecución y contratos de datos:** secuencia paso a paso (y contratos HTTP JSON si aplica), respetando el uso del puerto `Reloj` y el manejo unificado de errores (`PA-03`).
4. **Cobertura de escenarios:** tabla que mapee cada escenario de `spec.md` con los componentes que lo satisfacen.
5. **Fuera de alcance:** qué no se toca en este caso de uso para proteger el MVP.

## Reglas estrictas
- **Prohibido inventar componentes, puertos o tecnologías** que no existan en `docs/adr/` ni en `docs/vistas/03-desarrollo.md`. Si falta una decisión arquitectónica, **no la tomes**: déjala registrada como pendiente para crear su ADR primero.
- **No adelantes fases:** no crees `tasks.md` ni código.
- **Detente al terminar** para revisión y aprobación de **Alejandro o Milton (Gerentes de desarrollo)** antes del commit.
