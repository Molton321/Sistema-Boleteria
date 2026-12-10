# Revisión de la iteración 1

Fecha: 03/12/2026 · Presenta: **Alejandro** (Líder de equipo, `@AlejoPress4`)  
Asisten: **Alejandro** (`@AlejoPress4`), **Juan Manuel** (`@Aguirre1124`) y **Milton** (`@Molton321`)  
*Nota: Acta consolidada con la evidencia real de `v0.1`, los aportes del equipo y la retroalimentación recibida del docente en la revisión de clase.*

---

## 1. Resultado por ítem

Comparación directa frente a lo comprometido en [planeacion.md](planeacion.md) (9 ítems, `26.0 h` planeadas):

| Issue | Ref. Backlog | Ítem | Sub-issues / PRs | Estado en `v0.1` | Observaciones |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `#1` | `IT-01` | Entorno base TS/React, PostgreSQL Docker, migraciones, `dependency-cruiser`, aceptación de ADRs y vistas `4+1` | `SUB-01` (`#15`) · PR `#26`, PR `#29` | **Terminado** | CI en verde, `0` violaciones `dependency-cruiser`, `ADR-001`..`ADR-009` en `Aceptado`, vistas `4+1` y secuencias `ESC-01`–`ESC-04` completas. |
| `#2` | `IT-02` | Puerto `Reloj`, `RelojSistema`, `RelojControlable`, `/api/reloj` y barra de control UI | `SUB-02` (`#16`) · PR `#27` | **Terminado** | Demostración temporal activa con `CLOCK_MODE=controllable` y bloqueo `403` en `CLOCK_MODE=system`. |
| `#3` | `IT-03` | `AdaptadorSIASimulado`, `ScriptDatosDemo` idempotente y `README.md` desde cero | `SUB-03` (`#17`) · PR `#28` | **Terminado** | `npm run migrate` y `npm run seed` validados en PostgreSQL 16 (organizador, eventos, localidades y SIA). |
| `#4` | `CU-09` | Autenticar organizador (login JWT y middleware administrativo) | `SUB-04` (`#18`) · PR `#32` | **En curso en `v0.1` *(completado al arranque de Iter. 2)*** | En `v0.1` iba parcial (`T-01`–`T-03`); al inicio de Iteración 2 Juan Manuel completó `T-01`–`T-07` con `validacion.md` en PR `#32` (pendiente de revisión final y merge). |
| `#5` | `CU-01` | Gestionar evento y localidades en borrador | `SUB-05` (`#19`) · rama `feat/cu01-gestionar-evento` | **No terminado en `v0.1` *(ya avanzado en Iter. 2)*** | Arrastrado a Iteración 2; ya implementado (`T-01`–`T-08` con `validacion.md`) en rama remota, pendiente abrir PR en cadena sobre `cu09`. |
| `#6` | `CU-02` | Publicar evento en cartelera | `SUB-06` (`#20`) · rama `feat/cu02-publicar-evento` | **No terminado en `v0.1` *(ya avanzado en Iter. 2)*** | Arrastrado a Iteración 2; ya implementado (`T-01`–`T-05` con `validacion.md`) en rama remota, pendiente abrir PR en cadena sobre `cu01`. |
| `#7` | `CU-03` | Consultar cartelera y cupo disponible | `SUB-07` (`#21`) · rama `feat/cu03-consultar-cartelera` | **No terminado en `v0.1` *(ya avanzado en Iter. 2)*** | Arrastrado a Iteración 2; ya implementado (`T-01`–`T-06` con `validacion.md`) en rama remota, pendiente abrir PR en cadena sobre `cu02`. |
| `#8` | `CU-04` | Reservar boletas con cálculo de tarifa SIA y plazo 10 min | `SUB-08` (`#22`) · PR `#31` (abierto, CI verde)<br>`SUB-09` (`#23`) | **En curso / No terminado en `v0.1`** | `SUB-08` (dominio, puertos y `ServicioReservarBoletas`, `T-01`..`T-05`) completado en PR `#31` (`0` violaciones `depcruise` y CI en verde); `SUB-09` (adaptador PG `FOR UPDATE`, HTTP, UI y validación) entra como prioridad #1 al arranque de Iteración 2. |
| `#9` | `CU-05` | Pagar reserva con ePayco Sandbox y emitir boletas QR con Resend | `SUB-10` (`#24`) · PR `#39`<br>`SUB-11` (`#25`) · PR `#40` | **No terminado en `v0.1` *(ya avanzado en Iter. 2)*** | No alcanzó `v0.1`, pero al arranque de Iteración 2 Alejandro completó `T-01`–`T-08` (`PR #39` núcleo + `PR #40` adaptadores ePayco/Resend/HTTP/UI/`validacion.md` con `0` cambios en `hexagono/`), pendientes de revisión y merge en cadena tras `#31`. |

### Comparación Planeado vs. Real (horas por integrante)

| Integrante | Planeado Iter. 1 | Completado en `v0.1` | En revisión / Pendiente al corte `v0.1` | Horas reales *(estimado por trazabilidad)* |
| :--- | :---: | :---: | :--- | :---: |
| **Milton** (`@Molton321`) | `9.0 h` | `7.0 h` (`SUB-01`, `SUB-02`, `SUB-03`) | `2.0 h` (`SUB-09` bloqueado por `#22`) | `~7.0 h` |
| **Alejandro** (`@AlejoPress4`) | `8.5 h` | Documentación ADRs y vistas `4+1` (PR `#29`) + `3.0 h` de `SUB-08` listas en PR `#31` | `5.5 h` (`SUB-10`/`SUB-11` ya abiertas en PRs `#39` y `#40` al arranque de Iter. 2) | `~6.0 h` |
| **Juan Manuel** (`@Aguirre1124`) | `8.5 h` | Revisión e integración de PRs `#26`–`#29`, tablero/issues `#1`–`#25` + `CU-09` parcial (`T-01`–`T-03`) en PR `#32` | `CU-09` (`T-04`–`T-07`) y `CU-01`..`CU-03` *(ya completados en ramas al arranque de Iter. 2)* | `~4.5 h` |
| **Total equipo** | **`26.0 h`** | **`3 / 9` ítems cerrados en `v0.1` (`+ PR #31` y `PR #32` abiertos)** | **`6` CUs arrastrados a Iter. 2 (`CU-09`, `CU-01`..`CU-03` y `CU-05` ya implementados en ramas/PRs)** | **`~17.5 h`** |

---

## 2. Demostración

- **Versión demostrada:** Etiqueta **`v0.1`** en GitHub (commit `c38b9ae`, rama `main`).
- **Evidencia verificable en el repositorio:**
  1. **Arquitectura documentada y aprobada:** `ADR-001` a `ADR-009` en estado `Aceptado`, vistas `4+1` completas (`contexto.md`, `01-logica.md`, `02-procesos.md`, `03-desarrollo.md`, `04-fisica.md`) y diagramas de secuencia `ESC-01` a `ESC-04`.
  2. **CI en verde en los PRs `#26`, `#27`, `#28` y `#29`:** compilación estricta TypeScript (`backend` y `frontend`), `dependency-cruiser` con **`0` violaciones** sobre `src/backend/hexagono/`, migraciones SQL y `npm run seed` idempotente contra PostgreSQL 16.
  3. **Puerto `Reloj` funcional end-to-end:** `RelojSistema`, `RelojControlable`, endpoints `/api/reloj` y componente `BarraReloj.tsx` en la interfaz web.
  4. **SIA simulado y arranque reproducible:** `AdaptadorSIASimulado` + `ScriptDatosDemo` + `README.md` ejecutable desde cero.
  5. **Avance inmediato del núcleo de negocio:** PR `#31` (`SUB-08` / `CU-04`, 5 commits SDD `T-01`–`T-05`, CI verde), PR `#32` (`SUB-04` / `CU-09` completo `T-01`–`T-07`), PRs `#39`/`#40` (`SUB-10`/`SUB-11` / `CU-05` completo `T-01`–`T-08`) y ramas remotas `feat/cu01`..`feat/cu03` listas para abrir PRs al arranque de Iteración 2.

---

## 3. Retroalimentación recibida

| Observación / Solicitud | Origen (Docente / Equipo) | Acción acordada | Issue asociado |
| :--- | :--- | :--- | :---: |
| La documentación arquitectónica (`ADR-001`..`ADR-009`, vistas `4+1`, `specs/`) está muy bien estructurada y no requiere ajustes. | Docente | Mantener el estándar documental y SDD durante la Iteración 2, actualizando `docs/arquitectura.md` y `docs/USO_IA.md` al cierre `v1.0`. | — |
| Faltó mayor avance de código funcional integrado en `v0.1` (arrastre de casos de uso a Iteración 2). | Docente | Priorizar inmediatamente la integración de PRs (`#31`, `#32`, `CU-01`..`CU-03`, `#39`, `#40`), destrabar `SUB-09`, implementar `CU-06`, **Wompi Sandbox** (`IT-04`) y **SMTP / Nodemailer** (`IT-05`) para la entrega final del **10/12/2026** (`v1.0`). | `#10`, `#13`, `#14`, `#18`–`#25` |
| El cambio de roles respecto a la asignación inicial debe quedar trazado explícitamente en el formato oficial de roles (análogo al registro de decisiones en los ADRs). | Docente | Actualizar la sección `## 4. Historial de rotaciones` en [docs/equipo/roles.md](../../equipo/roles.md) registrando la asignación inicial (`01/12/2026 13:47`) y el reajuste completo de los 5 roles TSPi (`01/12/2026 19:11`) con responsables anteriores, nuevos responsables y motivo mediante PR dedicado. | — |

---

## 4. Cambios al backlog

- **Ítems arrastrados de Iteración 1 a Iteración 2:**
  - `#8` (`CU-04`): integrar PR `#31` (`SUB-08`) y ejecutar inmediatamente `#23` (`SUB-09`, prioridad #1 de Milton).
  - `#4` (`CU-09`), `#5` (`CU-01`), `#6` (`CU-02`), `#7` (`CU-03`): entran al arranque de Iteración 2 (Juan Manuel).
  - `#9` (`CU-05`): `#24` (`SUB-10`) y `#25` (`SUB-11`) entran al arranque de Iteración 2 (Alejandro).
- **Ajuste de alcance por capacidad (`RN-01`):** debido a los arrastres de Iteración 1 (`16.0 h` restantes de código), el equipo prioriza en [iteracion-02/planeacion.md](../iteracion-02/planeacion.md) el flujo MVP completo (`CU-09`, `CU-01`..`CU-05`), las exigencias no negociables de intercambio por `.env` (`IT-04`, `IT-05`) y `CU-06` (`EAC-03`), dejando `CU-07` y `CU-08` sujetos a la confirmación de capacidad final del equipo.

---

## 5. Próximos pasos

1. Integrar en cadena los PRs ya listos (`#31` `SUB-08`, `#32` `CU-09` parcial, `#39` `SUB-10` y `#40` `SUB-11`) para desbloquear de inmediato `#23` (`SUB-09` de Milton).
2. Consolidar horas reales de Juan Manuel y Milton, registrar la retroalimentación del docente y cerrar la Retrospectiva de la Iteración 1 ([retrospectiva.md](retrospectiva.md)), haciendo seguimiento en Iteración 2 a los 4 issues `mejora` (`#33`, `#34`, `#35` y `#36`).
3. Congelar [docs/ceremonias/iteracion-02/planeacion.md](../iteracion-02/planeacion.md) con **Wompi Sandbox** (`IT-04`) y **SMTP / Nodemailer** (`IT-05`) confirmados, y crear `SUB-12`, `SUB-13` y `SUB-14` en GitHub Projects.
