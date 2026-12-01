# Normas del equipo

Equipo Sistema de Boletería · 3 integrantes (Milton, Juan Manuel y Alejandro) · Acordadas el 01/12/2026

## 1. Comunicación

- **Canal oficial:** Grupo del equipo en WhatsApp / Discord para coordinación rápida y **GitHub Discussions** (categoría `Daily`) para el seguimiento diario asíncrono.
- **Horario de respuesta:** Lunes a sábado, de 8:00 a. m. a 8:00 p. m.
- **Tiempo máximo de respuesta:** 4 horas dentro del horario acordado.
- **Regla de transparencia:** Cualquier decisión técnica o cambio de alcance acordado por chat se refleja el mismo día en un issue, ADR o comentario de Pull Request en GitHub.

## 2. Reuniones y ceremonias

| Ceremonia | Frecuencia / Momento | Duración (timebox) | Modalidad | Lidera | Registro |
| :--- | :--- | :--- | :--- | :--- | :--- |
| Planeación de iteración | Inicio de cada iteración | 45 min | Virtual / presencial | Juan Manuel (Planeación) | `docs/ceremonias/iteracion-0X/planeacion.md` |
| Seguimiento diario (Daily) | Diario (lunes a sábado) | 10 min (asíncrono) | GitHub Discussions (`Daily`) | Alejandro (Líder) | Hilo diario: qué hice, qué haré, impedimentos |
| Refinamiento de backlog | Mitad de iteración | 30 min | Virtual | Alejandro y Milton (Desarrollo) | Issues actualizados con etiquetas y estimación |
| Revisión / Demo | Cierre de cada iteración | 30 min | En clase / virtual | Alejandro (Líder) | `docs/ceremonias/iteracion-0X/revision.md` |
| Retrospectiva | Después de la revisión | 30 min | Virtual / presencial | Juan Manuel (Calidad y proceso) | `docs/ceremonias/iteracion-0X/retrospectiva.md` + issues `mejora` |

- Todos los integrantes asisten a las ceremonias con igual tiempo de participación.
- Un retraso mayor a 10 minutos sin aviso previo se registra en el acta correspondiente.

## 3. Toma de decisiones

1. **Consenso primero:** Todas las decisiones de arquitectura, alcance MVP y priorización se discuten en equipo con base en los drivers de `docs/drivers.md`.
2. **Mayoría simple:** Si tras 15 minutos no hay consenso, se somete a votación entre los 3 integrantes.
3. **Empate o criterio técnico/proceso:** Decide el rol TSPi responsable del área (Desarrollo para arquitectura, Calidad para estándares/PR, Planeación para alcance/capacidad, Líder para coordinación general).
4. **Registro obligatorio:** Toda decisión arquitectónica importante y difícil de cambiar queda en un ADR dentro de `docs/adr/`.

## 4. Cumplimiento e imprevistos

- **Aviso oportuno:** Cualquier bloqueo académico, técnico o personal que impida completar una tarea se comunica con al menos **24 horas de anticipación** en el canal oficial y en el issue asignado.
- **Tamaño máximo de tareas:** Ninguna tarea (sub-issue) puede superar las **4 horas**; si crece, se divide con el Gerente de Planeación antes de continuar.
- **Reasignación:** Si un integrante enfrenta un imprevisto justificado, el equipo redistribuye tareas desde el tablero de GitHub Projects para proteger el objetivo de la iteración.

## 5. Respeto, desacuerdos y calidad

- Las revisiones de Pull Requests y retrospectivas se enfocan siempre en el código, la arquitectura y el proceso, **nunca en la persona**.
- Todo código generado con asistencia de IA se revisa línea por línea antes del commit; **ningún integrante hace commit de código que no entienda y no pueda explicar ni modificar en vivo** (sustentación individual de 15 minutos).
- Ningún Pull Request se aprueba si viola la regla de dependencia del núcleo o contradice una especificación en `specs/`.

## 6. Entregas internas y flujo Git

- **Ramas:** `main` es la rama estable y protegida. Cada tarea o funcionalidad se desarrolla en una rama propia (`docs/...`, `feat/cu04-...`, `fix/...`, `chore/...`).
- **Pull Requests:** Todo cambio entra por PR con `Closes #<numero>` en la descripción y es revisado por **al menos un integrante distinto al autor**, aplicando [checklist-pr.md](checklist-pr.md).
- **Commits SDD:** En la Etapa 2 (Implementación), cada tarea `T-xx` de `tasks.md` produce **un commit individual** con el ID de la tarea en el mensaje (ej. `T-01 Entidad Evento y Localidad (CU-01)`).
- **Corte interno:** Las entregas internas cierran **24 horas antes** de la fecha oficial de cada etiqueta (`v0.1` y `v1.0`) para revisión conjunta y validación final.

## 7. Firmas de acuerdo

Al aprobar este documento en el repositorio, todos los integrantes aceptan cumplir estas normas durante todo el proyecto:

| Integrante | Usuario GitHub | Rol TSPi asignado | Estado | Fecha |
| :--- | :--- | :--- | :--- | :--- |
| **Alejandro** | `@AlejoPress4` | Líder de equipo (primario) + Gerente de desarrollo (secundario) | Acordado | 01/12/2026 |
| **Juan Manuel** | `@Aguirre1124` | Gerente de planeación (primario) + Gerente de calidad y proceso (secundario) | Acordado | 01/12/2026 |
| **Milton** | `@Molton321` | Gerente de soporte (primario) + Gerente de desarrollo (secundario) | Acordado | 01/12/2026 |
