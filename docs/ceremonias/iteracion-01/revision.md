# Revisión de la iteración 1

Fecha: 03/12/2026 · Presenta: **Alejandro** (Líder de equipo, `@AlejoPress4`)  
Asisten: **Alejandro** (`@AlejoPress4`), **Juan Manuel** (`@Aguirre1124`) y **Milton** (`@Molton321`)  
*Nota: Documento base preparado con la evidencia real de `v0.1` y los aportes del equipo; la sección de retroalimentación del docente se completa durante la demostración en clase.*

---

## 1. Resultado por ítem

Comparación directa frente a lo comprometido en [planeacion.md](planeacion.md) (9 ítems, `26.0 h` planeadas):

| Issue | Ref. Backlog | Ítem | Sub-issues / PRs | Estado en `v0.1` | Observaciones |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `#1` | `IT-01` | Entorno base TS/React, PostgreSQL Docker, migraciones, `dependency-cruiser`, aceptación de ADRs y vistas `4+1` | `SUB-01` (`#15`) · PR `#26`, PR `#29` | **Terminado** | CI en verde, `0` violaciones `dependency-cruiser`, `ADR-001`..`ADR-009` en `Aceptado`, vistas `4+1` y secuencias `ESC-01`–`ESC-04` completas. |
| `#2` | `IT-02` | Puerto `Reloj`, `RelojSistema`, `RelojControlable`, `/api/reloj` y barra de control UI | `SUB-02` (`#16`) · PR `#27` | **Terminado** | Demostración temporal activa con `CLOCK_MODE=controllable` y bloqueo `403` en `CLOCK_MODE=system`. |
| `#3` | `IT-03` | `AdaptadorSIASimulado`, `ScriptDatosDemo` idempotente y `README.md` desde cero | `SUB-03` (`#17`) · PR `#28` | **Terminado** | `npm run migrate` y `npm run seed` validados en PostgreSQL 16 (organizador, eventos, localidades y SIA). |
| `#4` | `CU-09` | Autenticar organizador (login JWT y middleware administrativo) | `SUB-04` (`#18`) | **No terminado** | Pasa a Iteración 2 como prioridad alta para habilitar el panel de administración. |
| `#5` | `CU-01` | Gestionar evento y localidades en borrador | `SUB-05` (`#19`) | **No terminado** | Pasa a Iteración 2. |
| `#6` | `CU-02` | Publicar evento en cartelera | `SUB-06` (`#20`) | **No terminado** | Pasa a Iteración 2. |
| `#7` | `CU-03` | Consultar cartelera y cupo disponible | `SUB-07` (`#21`) | **No terminado** | Pasa a Iteración 2. |
| `#8` | `CU-04` | Reservar boletas con cálculo de tarifa SIA y plazo 10 min | `SUB-08` (`#22`) · PR `#31` (abierto)<br>`SUB-09` (`#23`) | **En curso / No terminado en `v0.1`** | `SUB-08` (dominio, puertos y `ServicioReservarBoletas`, `T-01`..`T-05`) completado y en revisión en PR `#31` (`0` violaciones `depcruise`); `SUB-09` (adaptador PG `FOR UPDATE`, HTTP, UI y validación) pasa como prioridad #1 al arranque de Iteración 2. |
| `#9` | `CU-05` | Pagar reserva con ePayco Sandbox y emitir boletas QR con Resend | `SUB-10` (`#24`), `SUB-11` (`#25`) | **No terminado** | Pasa a Iteración 2 inmediatamente después de integrar `#31`. |

### Comparación Planeado vs. Real (horas por integrante)

| Integrante | Planeado Iter. 1 | Completado en `v0.1` | En revisión / Pendiente | Horas reales *(confirmar al cierre)* |
| :--- | :---: | :---: | :--- | :---: |
| **Milton** (`@Molton321`) | `9.0 h` | `7.0 h` (`SUB-01`, `SUB-02`, `SUB-03`) | `2.0 h` (`SUB-09` bloqueado por `#22`) | `~7.0 h` *(ajustar valor exacto)* |
| **Alejandro** (`@AlejoPress4`) | `8.5 h` | Documentación ADRs y vistas `4+1` (PR `#29`) + `3.0 h` de `SUB-08` listas en PR `#31` | `5.5 h` (`SUB-10`, `SUB-11`) | `~5.5 h` *(ajustar valor exacto)* |
| **Juan Manuel** (`@Aguirre1124`) | `8.5 h` | Revisión e integración de PRs `#26`–`#29` y montaje de tablero/issues `#1`–`#25` | `8.5 h` (`SUB-04` a `SUB-07`) | `[Confirmar horas reales]` |
| **Total equipo** | **`26.0 h`** | **`3 / 9` ítems cerrados en `v0.1` (`+ SUB-08` en PR `#31`)** | **`6` CUs arrastrados a Iter. 2** | **`[Consolidar en revisión]`** |

---

## 2. Demostración

- **Versión demostrada:** Etiqueta **`v0.1`** en GitHub (commit `c38b9ae`, rama `main`).
- **Evidencia verificable en el repositorio:**
  1. **Arquitectura documentada y aprobada:** `ADR-001` a `ADR-009` en estado `Aceptado`, vistas `4+1` completas (`contexto.md`, `01-logica.md`, `02-procesos.md`, `03-desarrollo.md`, `04-fisica.md`) y diagramas de secuencia `ESC-01` a `ESC-04`.
  2. **CI en verde en los PRs `#26`, `#27`, `#28` y `#29`:** compilación estricta TypeScript (`backend` y `frontend`), `dependency-cruiser` con **`0` violaciones** sobre `src/backend/hexagono/`, migraciones SQL y `npm run seed` idempotente contra PostgreSQL 16.
  3. **Puerto `Reloj` funcional end-to-end:** `RelojSistema`, `RelojControlable`, endpoints `/api/reloj` y componente `BarraReloj.tsx` en la interfaz web.
  4. **SIA simulado y arranque reproducible:** `AdaptadorSIASimulado` + `ScriptDatosDemo` + `README.md` ejecutable desde cero.
  5. **Avance inmediato del núcleo de negocio:** PR `#31` (`SUB-08` / `CU-04`, 5 commits SDD `T-01`–`T-05`) listo para integración sin conflictos con `CU-01`.

---

## 3. Retroalimentación recibida

| Observación / Solicitud | Origen (Docente / Equipo) | Acción acordada | Issue asociado |
| :--- | :--- | :--- | :---: |
| Confirmar estrategia de 1.ª pasarela/mensajería en flujo inicial + 2.ª pasarela/mensajería en PRs dedicados (`ADR-006`/`ADR-007`) demostrando `0` cambios en `hexagono/`. | Consulta del Líder ante el docente | `[Registrar respuesta del docente en clase]` | `#13`, `#14` |
| Confirmar fecha exacta de sustentación individual para fijar la etiqueta `v1.0` un día antes. | Consulta del Líder ante el docente | `[Registrar fecha acordada]` | — |
| `[Agregar aquí observaciones del docente tras la demo v0.1]` | Docente | `[Definir ajuste]` | `[#NN]` |

---

## 4. Cambios al backlog

- **Ítems arrastrados de Iteración 1 a Iteración 2:**
  - `#8` (`CU-04`): integrar PR `#31` (`SUB-08`) y ejecutar inmediatamente `#23` (`SUB-09`, prioridad #1 de Milton).
  - `#4` (`CU-09`), `#5` (`CU-01`), `#6` (`CU-02`), `#7` (`CU-03`): entran al arranque de Iteración 2 (Juan Manuel).
  - `#9` (`CU-05`): `#24` (`SUB-10`) y `#25` (`SUB-11`) entran al arranque de Iteración 2 (Alejandro).
- **Ajuste de alcance por capacidad (`RN-01`):** debido a los arrastres de Iteración 1 (`16.0 h` restantes de código), el equipo prioriza en [iteracion-02/planeacion.md](../iteracion-02/planeacion.md) el flujo MVP completo (`CU-09`, `CU-01`..`CU-05`), las exigencias no negociables de intercambio por `.env` (`IT-04`, `IT-05`) y `CU-06` (`EAC-03`), dejando `CU-07` y `CU-08` sujetos a la confirmación de capacidad final del equipo.

---

## 5. Próximos pasos

1. Revisar e integrar PR `#31` (`Closes #22`) para desbloquear de inmediato `#23` (`SUB-09` de Milton).
2. Consolidar horas reales y cerrar la Retrospectiva de la Iteración 1 ([retrospectiva.md](retrospectiva.md)), haciendo seguimiento en Iteración 2 a los 4 issues creados con etiqueta `mejora` (`#33`, `#34`, `#35` y `#36`).
3. Validar y congelar [docs/ceremonias/iteracion-02/planeacion.md](../iteracion-02/planeacion.md) con las horas reales y la capacidad acordada para la semana de cierre (`v1.0`).
