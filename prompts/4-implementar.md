# Prompt 4 — Fase 4: Implementar (una sola tarea `T-XX`)

## Entradas obligatorias
Lee únicamente:
1. `AGENTS.md`
2. `docs/arquitectura.md`
3. `specs/<NNN-nombre>/spec.md`, `plan.md` y `tasks.md`
4. Los archivos existentes en `src/` estrictamente necesarios para la tarea indicada

## Tarea
Implementa **únicamente la tarea `T-XX`** solicitada en el mensaje de arranque:
- Crea o modifica **solo los archivos listados en `T-XX`**.
- Respeta estrictamente:
  - La regla de dependencia (`hexagono/` con 0 imports de `adaptadores/`, frameworks HTTP, drivers SQL ni SDKs externos).
  - El uso del puerto `Reloj` (jamás `new Date()`/`Date.now()` en reglas de negocio ni `NOW()` en SQL de vigencia).
  - Clean Code, SOLID y el glosario de `docs/arquitectura.md` sección 10.
  - El alcance MVP (cero código especulativo fuera de `spec.md` y `plan.md`).
- Si detectas que un comportamiento en `spec.md` debe ajustarse, **detente y pregunta** antes de cambiar código (regla *spec-anchored*).
- Al concluir la tarea:
  1. Marca `[x]` en la casilla de `T-XX` dentro de `specs/<NNN-nombre>/tasks.md`.
  2. Ejecuta verificación de compilación TypeScript y regla de dependencia (`npx depcruise` / `grep`) si modificaste `src/backend/`.
  3. Lista exactamente los archivos creados/modificados.
  4. Propón el mensaje de commit con el formato: `T-XX Descripción breve (CU-NN)`.

## Reglas estrictas
- **Prohibido implementar más de una tarea en la misma sesión.**
- **Prohibido hacer `git commit` o `git push` sin revisión humana.**
- **Detente al terminar** para que el autor revise el diff completo y abra el PR correspondiente.
