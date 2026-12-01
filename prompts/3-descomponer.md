# Prompt 3 — Fase 3: Descomponer (`tasks.md`)

## Entradas obligatorias
Lee únicamente:
1. `AGENTS.md`
2. `docs/arquitectura.md`
3. `specs/<NNN-nombre>/spec.md`
4. `specs/<NNN-nombre>/plan.md` (aprobado por el Gerente de desarrollo)

## Tarea
Crea `specs/<NNN-nombre>/tasks.md` con una lista ordenada de tareas pequeñas `T-01`, `T-02`, ..., `T-NN`:
- Cada tarea lleva casilla sin marcar `- [ ] **T-XX:** ...`.
- **Orden estricto de adentro hacia afuera:**
  1. Dominio (`hexagono/dominio/`)
  2. Puertos de entrada y salida (`hexagono/puertos/`)
  3. Caso de uso (`hexagono/aplicacion/`)
  4. Adaptadores de salida (`adaptadores/salida/`)
  5. Adaptadores de entrada y composición (`adaptadores/entrada/`, `configuracion/`, `main.ts`)
  6. Interfaz web mínima en `src/frontend/`
  7. **Última tarea obligatoria:** Validación escenario por escenario (`prompts/5-validar.md` → `validacion.md`).
- **Granularidad:** cada tarea toca idealmente **una sola clase o archivo principal** (y se agrupa en sub-issues de máximo **4 horas** en GitHub Projects).
- Para cada tarea indica explícitamente:
  - Archivo(s) exacto(s) a crear o modificar.
  - Escenarios de `spec.md` que atiende.
  - Dependencias previas (`Depende de: T-XX`).
  - Estimación orientativa en horas (siempre <= 4 h).

## Reglas estrictas
- Todos los escenarios de `spec.md` deben aparecer cubiertos al menos por una tarea.
- **No escribas código en `src/`.**
- **Detente al terminar** para revisión humana y creación de sub-issues en GitHub Projects antes del commit.
