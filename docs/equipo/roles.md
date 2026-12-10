# Roles del equipo

Equipo Sistema de Boletería · Modelo de referencia: **TSPi (Team Software Process introductory)**

> **Nota sobre equipo de 3 integrantes (`RN-01`):** Conforme a la guía del proyecto final, todos los integrantes participan activamente en el desarrollo técnico (backend, frontend, datos, pruebas de validación y documentación). Al contar con 3 integrantes en lugar de 5, cada integrante asume **un rol primario y un rol secundario explícito**, cubriendo los 5 roles de TSPi y compartiendo la responsabilidad de **Gerente de desarrollo** entre Alejandro y Milton para balancear la carga técnica y arquitectónica.

## 1. Asignación actual

| Rol TSPi | Responsable | Usuario GitHub | Tipo de asignación | Fecha de inicio | Rotación prevista |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **Líder de equipo** | **Alejandro** | `@AlejoPress4` | Rol primario | 01/12/2026 | Opcional al cierre de Iteración 1 |
| **Gerente de planeación** | **Juan Manuel** | `@Aguirre1124` | Rol primario | 01/12/2026 | Opcional al cierre de Iteración 1 |
| **Gerente de calidad y proceso** | **Juan Manuel** | `@Aguirre1124` | Rol secundario | 01/12/2026 | Opcional al cierre de Iteración 1 |
| **Gerente de soporte** | **Milton** | `@Molton321` | Rol primario | 01/12/2026 | Opcional al cierre de Iteración 1 |
| **Gerente de desarrollo** | **Alejandro y Milton** | `@AlejoPress4`, `@Molton321` | Rol secundario *(compartido)* | 01/12/2026 | Opcional al cierre de Iteración 1 |

## 2. Responsabilidades y evidencia verificable por rol

### Líder de equipo (Alejandro — Rol primario)
- Convoca y dirige las ceremonias semanales (revisión/demo) y el seguimiento diario en GitHub Discussions (`Daily`).
- Registra las actas de revisión (`revision.md`) y vela por el cumplimiento de los acuerdos del equipo en `docs/ceremonias/`.
- Actúa como interlocutor oficial del equipo ante el docente y desbloquea impedimentos de coordinación.

### Gerente de planeación + Gerente de calidad y proceso (Juan Manuel — Primario + Secundario)
- **Como Gerente de planeación (rol primario):**
  - Administra el tablero de **GitHub Projects** (estados, campos `Prioridad`, `Estimación (h)` e `Iteración`).
  - Traduce el catálogo de `docs/drivers.md` a Issues del backlog y verifica que ningún sub-issue supere las **4 horas**.
  - Lidera las sesiones de planeación (`planeacion.md`), balancea la capacidad realista del equipo (27 h netas/iteración) y compara horas planeadas vs. reales en cada revisión.
- **Como Gerente de calidad y proceso (rol secundario):**
  - Mantiene la lista de verificación de revisión de código en [checklist-pr.md](checklist-pr.md).
  - Vigila en cada Pull Request el cumplimiento de Clean Code, SOLID, especificación *spec-anchored* y **la regla de dependencia del núcleo** (`hexagono/` sin imports de `adaptadores/` ni frameworks).
  - Revisa y aprueba cada archivo `validacion.md` verificando evidencia real escenario por escenario.
  - Modera las retrospectivas (`retrospectiva.md`) y da seguimiento a los issues con etiqueta `mejora`.

### Gerente de soporte (Milton — Rol primario)
- Administra el repositorio GitHub, ramas, permisos, colaboradores y etiquetas (`v0.1`, `v1.0`).
- Mantiene actualizado el `README.md` de arranque desde cero, la configuración externa de adaptadores (`.env.example`) y el script de datos de demostración (incluyendo el SIA simulado).
- Asegura un entorno reproducible (Docker Compose, Node.js, `dependency-cruiser`) y desbloquea problemas de herramientas e infraestructura local.

### Gerente de desarrollo (Alejandro y Milton — Rol secundario compartido)
- Custodian la coherencia entre `docs/vision.md`, `docs/drivers.md`, `docs/adr/`, `docs/vistas/` y `docs/arquitectura.md`.
- Lideran la estrategia arquitectónica, la comparación del estilo arquitectónico (`ADR-001`) y las vistas `4+1`.
- Revisan y aprueban cada `specs/NNN-nombre/plan.md` frente a los ADRs y la vista de desarrollo (rechazando cualquier plan que invente componentes no documentados).
- Coordinan el refinamiento técnico, resuelven dudas de diseño del núcleo y supervisan la integración entre backend y frontend.

## 3. Áreas técnicas de desarrollo (todos programan)

Para asegurar aportes equilibrados y dominio del código en la sustentación individual (15 minutos), los tres integrantes participan en el desarrollo end-to-end:

| Integrante | Foco técnico sugerido (Iteraciones 1 y 2) | Participación transversal |
| :--- | :--- | :--- |
| **Alejandro** | Núcleo de dominio y casos de uso críticos (`CU-04`, `CU-05`, `CU-06`), puertos, integración de pasarelas/mensajería y composición hexagonal. | Dirección de ceremonias, interlocución con docente y aprobación arquitectónica de `plan.md`. |
| **Juan Manuel** | Autenticación organizador (`CU-09`), gestión/publicación de eventos y cartelera (`CU-01`, `CU-02`, `CU-03`), consulta de boletas (`CU-08`). | Tablero GitHub Projects, sub-issues `<= 4 h`, `validacion.md`, `dependency-cruiser` y revisión de PRs. |
| **Milton** | Entorno base (`IT-01`), puerto `Reloj` (`IT-02`), SIA simulado y script demo (`IT-03`), adaptadores PostgreSQL `FOR UPDATE`, cancelación (`CU-07`) y segundo adaptador en Iter. 2. | Repositorio/ramas, `README.md`, `.env`, Docker y co-aprobación técnica de `plan.md`. |

## 4. Historial de rotaciones

| Fecha | Rol modificado | Responsable anterior | Nuevo responsable | Motivo |
| :--- | :--- | :--- | :--- | :--- |
| 01/12/2026 13:47 | Asignación inicial | — | Alejandro (`@AlejoPress4`: Gerente de desarrollo — único), Juan Manuel (`@Aguirre1124`: Gerente de calidad y proceso — principal / Gerente de soporte — secundario), Milton (`@Molton321`: Líder de equipo — principal / Gerente de planeación — secundario) | Conformación inicial del equipo de 3 integrantes en Etapa 1 (Semana 0) para cubrir los 5 roles de TSPi. |
| 01/12/2026 19:11 | **Líder de equipo** | Milton (`@Molton321`, rol principal) | Alejandro (`@AlejoPress4`, rol primario) | Rebalanceo de roles en Etapa 1 para alinear la vocería ante el docente y la coordinación de ceremonias con la visión arquitectónica general. |
| 01/12/2026 19:11 | **Gerente de desarrollo** | Alejandro (`@AlejoPress4`, rol principal único) | Alejandro (`@AlejoPress4`) y Milton (`@Molton321`, rol secundario compartido) | Compartir la custodia arquitectónica entre dos integrantes y equilibrar la carga técnica con exactamente un rol primario y un rol secundario por persona. |
| 01/12/2026 19:11 | **Gerente de planeación** | Milton (`@Molton321`, rol secundario) | Juan Manuel (`@Aguirre1124`, rol primario) | Agrupar roles de alta afinidad operativa (planeación del tablero GitHub Projects + seguimiento de calidad y proceso) en un mismo responsable. |
| 01/12/2026 19:11 | **Gerente de calidad y proceso** | Juan Manuel (`@Aguirre1124`, rol principal) | Juan Manuel (`@Aguirre1124`, rol secundario) | Ajuste a rol secundario al asumir la Gerencia de planeación como rol primario, manteniendo continuidad en revisión de PRs, `validacion.md` y retrospectivas. |
| 01/12/2026 19:11 | **Gerente de soporte** | Juan Manuel (`@Aguirre1124`, rol secundario) | Milton (`@Molton321`, rol primario) | Consolidar la administración del repositorio (`Molton321/Sistema-Boleteria`), entorno Docker/CI, `README.md` y configuración externa en el titular del repositorio. |
