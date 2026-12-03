# Declaración de uso de Inteligencia Artificial

> Documento exigido por la guía del proyecto final: registra el agente utilizado, las fases de SDD y documentación en las que se usó, y las decisiones, revisiones y correcciones realizadas manualmente por el equipo.

## 1. Herramienta / Agente utilizado

- **Agente:** Antigravity (IDE con modelo Gemini).
- **Metodología de control:** Spec Driven Development (*spec-anchored*) gobernado por [AGENTS.md](../AGENTS.md) y los archivos de [prompts/](../prompts/).

## 2. Uso por etapa y fase

| Etapa / Fase | Uso del agente de IA | Qué decidió y revisó el equipo a mano |
| :--- | :--- | :--- |
| **Etapa 1 — Alineación (`/grill-me`)** | Análisis de las 9 presentaciones del curso y la guía del proyecto; entrevista guiada de decisiones técnicas y de proceso. | El equipo eligió conformación (3 integrantes), roles TSPi definitivos (Alejandro Líder/Desarrollo, Juan Manuel Planeación/Calidad y proceso, Milton Soporte/Desarrollo), estado `Propuesto` de `ADR-001`, stack provisional TS/React/PostgreSQL, ePayco Sandbox + Resend, y alcance estricto MVP. Registro completo en [docs/equipo/alineacion-inicial.md](equipo/alineacion-inicial.md). |
| **Etapa 1 — Documentación base (`docs/`)** | Redacción asistida de borradores estructurados de `vision.md`, `drivers.md`, `adr/`, vistas iniciales `01-logica` y `03-desarrollo`, `arquitectura.md`, `AGENTS.md`, `prompts/` y actas de equipo. | Revisión integral de consistencia de IDs, reglas de negocio y reajuste de roles TSPi antes del primer push para equilibrar roles primarios y secundarios (con Gerente de desarrollo compartido entre Alejandro y Milton). Las decisiones de stack quedaron en `Propuesto` por instrucción explícita del equipo para refinarlas antes de programar. |
| **Etapa 1 — Specs de Iteración 1 (`specs/`)** | Redacción asistida de `spec.md` (Gherkin), `plan.md` y `tasks.md` de los casos de uso de Iteración 1. | Auditoría completa de los 6 `plan.md` realizada por Alejandro (Líder / Gerente de desarrollo) contrastando ADRs, `03-desarrollo.md`, `001_esquema_inicial.sql` y adaptadores de `IT-01`..`IT-03`. |
| **Etapa 2 — Iteración 1 (ADRs y Vistas `4+1`)** | Redacción asistida de `contexto.md`, `02-procesos.md`, `04-fisica.md`, diagramas PlantUML C4/UML (`ESC-01` a `ESC-04`) y matriz de cobertura. | Aprobación formal de `ADR-001`, `ADR-003`, `ADR-004` y `ADR-005` en `chore/it01-entorno-base`; verificación manual de consistencia de nombres entre las 5 vistas, cumplimiento de las 5 secciones de la presentación 6 y correspondencia con `docker-compose.yml` y `.env.example`. |
| **Etapa 2 — Implementación (`src/`)** | *En curso (Iteración 1).* | *Cada tarea `T-xx` es revisada en PR por un integrante distinto al autor verificando Clean Code, SOLID y regla de dependencia.* |
| **Etapa 2 — Validación (`validacion.md`)** | *Pendiente (Iteraciones 1 y 2).* | *Juan Manuel (Gerente de calidad y proceso) verificará la evidencia real de cada escenario.* |

## 3. Reglas de autoría y no delegación

1. **Decisiones arquitectónicas:** Nunca se delegan al agente; cada decisión relevante queda en `docs/adr/` con justificación frente a drivers y consecuencias negativas aceptadas por el equipo.
2. **Revisión antes de commit:** Ningún archivo generado por el agente entra al repositorio sin lectura, revisión y comprensión del integrante responsable.
3. **Defensa individual:** Cada integrante (Milton, Juan Manuel y Alejandro) se compromete a entender, explicar y modificar en vivo cualquier archivo que figure bajo su autoría en el historial de Git.
