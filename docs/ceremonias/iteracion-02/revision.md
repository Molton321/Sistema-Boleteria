# Revisión de la iteración 2 (cierre `v1.0`)

Fecha: 09/12/2026 · Presenta: **Alejandro** (Líder de equipo, `@AlejoPress4`)  
Asisten: **Alejandro** (`@AlejoPress4`), **Juan Manuel** (`@Aguirre1124`) y **Milton** (`@Molton321`)  
Referencias: [planeacion.md](planeacion.md) · [cambio-pasarelas.md](cambio-pasarelas.md) · [retrospectiva.md](retrospectiva.md)

---

## 1. Resultado por ítem (Planeado vs. Entregado)

### A. Ítems comprometidos en la planeación de la Iteración 2 (`9 / 9` terminados)

Comparación directa frente a los 9 ítems comprometidos en [planeacion.md](planeacion.md) (`25.5 h / 27.0 h`):

| Issue | Ref. Backlog | Ítem | Sub-issues / PRs integrados en `main` | Estado en `v1.0` | Observaciones |
| :---: | :--- | :--- | :--- | :---: | :--- |
| `#4` | `CU-09` | Autenticar organizador (login JWT y middleware administrativo) | `SUB-04` (`#18`) · PR `#32` | **Terminado** | Login `POST /api/organizador/login`, `AdaptadorJWT` (`node:crypto` `scrypt` + `HS256`), `requiereOrganizador` (`401` sin JWT) y `LoginOrganizador.tsx`. |
| `#5` | `CU-01` | Gestionar evento y localidades en borrador | `SUB-05` (`#19`) · PR `#45` | **Terminado** | `Evento`/`Localidad`, `RepositorioEventosPG` transaccional, rutas protegidas con JWT y `GestionEventos.tsx`; localidades inmutables tras publicar. |
| `#6` | `CU-02` | Publicar evento en cartelera | `SUB-06` (`#20`) · PR `#45` | **Terminado** | `Evento.publicar(ahora)` con puerto `Reloj` (`ADR-008`), endpoint `POST /api/organizador/eventos/:id/publicar` y botón en UI. |
| `#7` | `CU-03` | Consultar cartelera y cupo disponible | `SUB-07` (`#21`) · PR `#45`, PR `#51` | **Terminado** | Cupo exacto `aforo - boletas - reservas vigentes` con `reloj.ahora()` (sin `NOW()`), `p95 = 71.7 ms < 2 s` (`EAC-04`) y enlace directo a reserva. |
| `#8` | `CU-04` | Reservar boletas con cálculo de tarifa SIA y plazo 10 min | `SUB-08` (`#22`, PR `#31`) · `SUB-09` (`#23`, PR `#46`) | **Terminado** | `PoliticaTarifa` (50 %/30 %/mayor en 1 boleta/evento), tope 4 boletas, `SELECT ... FOR UPDATE OF l` (`20` concurrentes sobre `4` cupos → `0` sobreventas, `EAC-02`). |
| `#9` | `CU-05` | Pagar reserva y emitir boletas con código QR | `SUB-10` (`#24`, PR `#39`) · `SUB-11` (`#25`, PR `#40`, fix `bc84bec`) | **Terminado** | Estados `APROBADO`/`RECHAZADO`/`PENDIENTE` sin doble cobro, códigos aleatorios de 128 bits + PNG QR (`AdaptadorGeneradorQR`) y notificación por mensajería. |
| `#13` | `IT-04` | Integrar segunda pasarela Sandbox (**Wompi Sandbox**) vía `.env` | `SUB-12` · PR `#47` | **Terminado** *(luego sustituida en `IT-06`)* | Integrada en `main` con **`0` cambios en `src/backend/hexagono/`**, demostrando `EAC-01` antes del cambio por bloqueo comercial (`ADR-010`/`ADR-011`). |
| `#14` | `IT-05` | Integrar segundo servicio de mensajería (**SMTP / Nodemailer**) vía `.env` | `SUB-13` · PR `#48` | **Terminado** | `AdaptadorNodemailer` (`MESSAGING_PROVIDER=nodemailer` ↔ `resend`) integrado con **`0` cambios en `src/backend/hexagono/`** (`RT-02`, `EAC-01`). |
| `#10` | `CU-06` | Procesar confirmación tardía de pago con reembolso automático (`EAC-03`) | `SUB-14` / `SUB-23` (`#64`) · PR `#72`, PR `#77` | **Terminado** | `ServicioProcesarConfirmacionPago`, `Reembolso` unificado con `CU-07`, bloqueo `FOR NO KEY UPDATE`, confirmación activa (`POST /api/pagos/confirmar`) y webhooks por `CU-06`, reembolso por proveedor original y 8/8 escenarios en `validacion.md`. |

### B. Ítems adicionales promovidos e incorporados durante la Iteración 2

Para cumplir el 100 % de los casos de uso primarios, resolver el bloqueo comercial de las pasarelas locales y entregar una interfaz web completa de punta a punta, el equipo amplió dedicación en la semana final (opción prevista en [planeacion.md §2](planeacion.md#2-capacidad-del-equipo-rn-01-y-análisis-de-arrastres)) e integró:

| Issue | Ref. Backlog | Ítem adicional incorporado | PRs integrados en `main` | Estado | Aporte clave |
| :---: | :--- | :--- | :--- | :---: | :--- |
| `#11` | `CU-07` | Cancelar evento publicado con reembolsos por el mismo medio y notificación *(condicional promovido)* | PR `#50` (Milton) | **Terminado** | Completa los **4 / 4 casos de uso primarios** (`CU-04`–`CU-07`) y las **10 / 10 reglas de negocio** del enunciado; 10/10 escenarios validados en `specs/007/validacion.md`. |
| — | `ADR-010`/`011` | Formalización de cambio de pasarelas + historial de rotaciones de roles TSPi *(observación docente Iter. 1)* | PR `#52`, PR `#53` (Alejandro) | **Terminado** | `ADR-010` (Stripe Test Mode), `ADR-011` (Pasarela Simulada), `ADR-006` marcado `Reemplazado`, `cambio-pasarelas.md` y `docs/equipo/roles.md` §4. |
| `#54` | `IT-06` | Implementar **Stripe Test Mode** y **Pasarela Simulada** vía `.env` (`SUB-15`, `SUB-16`, `SUB-17`) | PR `#74` (Milton; `#71`/`#73` consolidados) | **Terminado** | Reemplazó `epayco`/`wompi` por `stripe`/`simulada` con webhooks firmados (`/stripe`, `/simulada`, `rawBody`) y **`0` archivos modificados en `src/backend/hexagono/`**. |
| `#58` | `IT-07` | Interfaz web completa: flujo comprador, tema visual *"Teatro de noche"* y checkout Pasarela Simulada (`SUB-18`–`SUB-22`) | PR `#51`, PR `#70`, PR `#76` (Juan Manuel) | **Terminado** | Flujo continuo cartelera → reserva → pago → boletas QR, pantalla `/pasarela-simulada` (`APROBADO`/`RECHAZADO`/`PENDIENTE`) y `0` cambios en `hexagono/`. |
| `#65` | `IT-08` | Cierre de Iteración 2 y entrega `v1.0` (`#66` `SUB-24`, `#67` `SUB-25`, `#68` `SUB-26`, `#69` `SUB-27`) | PR `#75` (Retrospectiva), PR `#78` (`SUB-24`), este PR (`SUB-25`) y cierre `SUB-27` | **En cierre `v1.0`** | Documentación final alineada al código, actas completas, verificación desde cero y etiqueta `v1.0`. |

### C. Ítem no construido (diferido por priorización y capacidad)

| Issue | Ref. Backlog | Ítem | Prioridad (`drivers.md`) | Decisión y justificación |
| :---: | :--- | :--- | :--- | :--- |
| `#12` | `CU-08` | Consultar mis reservas y boletas con QR | Baja importancia, baja dificultad (*Hacer si sobra tiempo*) | **No construido en `v1.0`.** Se priorizó cerrar los **4 casos de uso primarios** (`CU-04`–`CU-07`), las integraciones no negociables `IT-04`/`IT-05`/`IT-06` y la interfaz web operativa (`IT-07`). El comprador ya recibe sus boletas con código único y QR descargable en pantalla (`PagoYBoletas.tsx`) y por correo electrónico (`CU-05`), cumpliendo el alcance MVP del enunciado. |

---

## 2. Comparación Planeado vs. Real (horas por integrante)

La planeación base comprometió **`25.5 h`** sobre una capacidad estándar de `27.0 h` (`9.0 h` por integrante). Al promover `CU-07` (`4.5 h`) e incorporar `IT-06` (reemplazo a Stripe/Simulada), `IT-07` (tema y pantalla checkout simulada) y el cierre `IT-08`, el equipo acordó ampliar su dedicación en la semana final (`~12.5–13.0 h` por integrante), reflejando los aportes verificables en Git (`110` commits integrados en `main` desde `v0.1`):

| Integrante | Planeado base Iter. 2 | Horas reales *(estimadas por trazabilidad de PRs/commits)* | Commits en Iter. 2 *(desde `v0.1`)* | Aporte verificable principal |
| :--- | :---: | :---: | :---: | :--- |
| **Alejandro** (`@AlejoPress4`)<br>*Líder / Desarrollo* | `9.0 h` | **`~12.5 h`** | `45` | `CU-05` (PRs `#39`, `#40`, fix seguridad `bc84bec`), `CU-06` (`specs/006` + `T-01`–`T-07`, PR `#72`), actas Iter. 1 (PR `#41`), `ADR-010`/`ADR-011` + `cambio-pasarelas.md` (PR `#52`), historial de roles (PR `#53`), cierre documental `SUB-24` (PR `#78`) y `SUB-25` (`revision.md`). |
| **Juan Manuel** (`@Aguirre1124`)<br>*Planeación / Calidad* | `8.5 h` | **`~12.5 h`** | `42` | `CU-09` (PR `#32`), `CU-01`–`CU-03` (PR `#45`), fix flujo comprador (PR `#51`), `IT-07` tema visual y checkout `/pasarela-simulada` (PRs `#70`, `#76`), fix `CU-06` + `FOR NO KEY UPDATE` (PR `#77`), `retrospectiva.md` (PR `#75`), revisión/auditoría de PRs (hallazgo de firma en `#40`, resolución de conflicto `aea5556` en `#72`) y tablero GitHub Projects. |
| **Milton** (`@Molton321`)<br>*Soporte / Desarrollo* | `8.0 h` | **`~13.0 h`** | `23` | `CU-04` `SUB-09` `FOR UPDATE` + `FormularioReserva` (PR `#46`), `IT-04` Wompi (PR `#47`), `IT-05` Nodemailer (PR `#48`), `CU-07` cancelar evento (PR `#50`), `IT-06` Stripe Test Mode + Pasarela Simulada (PR `#74`), soporte CI/Docker y cierre `SUB-27` / etiqueta `v1.0`. |
| **Total equipo** | **`25.5 h`** *(base)* | **`~38.0 h`** *(con `CU-07` + `IT-06` + `IT-07` + `IT-08`)* | **`110`** | **`9 / 9` ítems planeados + `CU-07` + `IT-06` + `IT-07` entregados (`8 / 9` casos de uso del catálogo; `4 / 4` primarios).** |

---

## 3. Cambio arquitectónico de pasarelas durante la Iteración 2 (`ADR-010` y `ADR-011`)

Durante la validación final de credenciales externas se materializó el riesgo `R-02`: tanto **ePayco Sandbox** como **Wompi Sandbox** exigen documentación comercial formal de una empresa constituida (RUT/NIT empresarial, Cámara de Comercio, cuenta bancaria comercial y KYC/KYB) para operar cuentas plenamente funcionales, requisito incompatible con un proyecto académico sin presupuesto (`RN-04`).

- **Respuesta arquitectónica y de proceso (09/12/2026):**
  1. Se convocó reunión extraordinaria documentada en [cambio-pasarelas.md](cambio-pasarelas.md) y se crearon **[ADR-010](../../adr/ADR-010-reemplazo-pasarela-principal-stripe.md)** (**Stripe Test Mode**, `PAYMENT_GATEWAY=stripe`, sin requisitos de empresa real, soporte en `COP`, tarjetas deterministas, webhooks `Stripe-Signature` y Refund API) y **[ADR-011](../../adr/ADR-011-segunda-pasarela-simulada-respaldo.md)** (**Pasarela Simulada**, `PAYMENT_GATEWAY=simulada`, respaldo offline y segunda pasarela configurable con pantalla `/pasarela-simulada`).
  2. Se preservó intacto [ADR-006](../../adr/ADR-006-integracion-pasarelas-pago.md), cambiando únicamente su estado a `Reemplazado por ADR-010 y ADR-011`.
  3. **Validación real de la Arquitectura Hexagonal (`OB-03`, `RT-02`, `EAC-01`):** Milton implementó ambas pasarelas y retiró ePayco/Wompi en **PR `#74` (`IT-06`)** con **`0` archivos modificados dentro de `src/backend/hexagono/`**, comprobando en un escenario real y no planificado que el núcleo es completamente independiente del proveedor de pagos.

---

## 4. Demostración de cierre (`v1.0`) y evidencia verificable

- **Estado de calidad técnica en `main` (`313e0c4`):**
  - `npm run typecheck && npm run build` (backend y frontend): **0 errores**.
  - `npm run arch:check` (`dependency-cruiser`): **`✔ no dependency violations found (72 modules, 204 dependencies cruised)`**.
  - `grep` de imports prohibidos y reloj directo en `src/backend/hexagono/`: **0 coincidencias**; `0` usos de `NOW()` en SQL de negocio.
  - `npm run migrate && npm run seed` idempotente sobre PostgreSQL 16 (Docker Compose): **OK**.
- **Flujos funcionales demostrables de principio a fin en interfaz web (`RT-05`):**
  1. **Organizador:** login JWT (`CU-09`, bloqueo `401` sin token `EAC-05`), creación/edición de borrador (`CU-01`), publicación con bloqueo de localidades (`CU-02`) y cancelación de evento publicado con anulación de reservas vigentes, reembolso por el mismo proveedor original y notificación (`CU-07`).
  2. **Comprador:** consulta de cartelera con cupo real y cierre por hora de inicio (`CU-03`, `p95 = 71.7 ms`), reserva sin contraseña con descuento SIA (50 %/30 %/mayor en 1 boleta/evento), tope 4 boletas, plazo 10 min y `0` sobreventas en concurrencia (`CU-04` / `EAC-02`), pago por **Stripe Test Mode** o **Pasarela Simulada** (`/pasarela-simulada`) con bloqueo en `PENDIENTE`, emisión de boletas con código aleatorio de 128 bits + QR PNG descargable y envío por **Resend** o **SMTP / Nodemailer** (`CU-05`).
  3. **Tiempo y confirmación tardía:** control temporal desde `BarraReloj.tsx` (`CLOCK_MODE=controllable`, bloqueo `403` en `CLOCK_MODE=system`) para demostrar vencimiento a 10 min, cierre de ventas en hora de inicio y confirmación tardía vía webhook firmado con recuperación de cupo o reembolso automático (`CU-06` / `EAC-03`).
  4. **Intercambio sin tocar código (`EAC-01`):** alternancia `PAYMENT_GATEWAY=stripe|simulada` y `MESSAGING_PROVIDER=resend|nodemailer` editando únicamente `.env` y reiniciando (`< 2 min`, `0` cambios en `hexagono/`).

---

## 5. Retroalimentación de Iteración 1 cerrada y pasos finales hacia `v1.0`

- **Observaciones del docente en Iteración 1 atendidas:**
  - *Trazabilidad del cambio de roles:* resuelta en [docs/equipo/roles.md §4](../../equipo/roles.md#4-historial-de-rotaciones) (PR `#53`).
  - *Avance funcional integrado:* cerrados todos los arrastres de Iteración 1 más `CU-06`, `CU-07`, `IT-04`, `IT-05`, `IT-06` e `IT-07` en `main`, con sus 8 carpetas `specs/` completas (`spec.md`, `plan.md`, `tasks.md`, `validacion.md`).
- **Acciones finales de cierre (`IT-08`):**
  1. Aprobar e integrar **PR `#77`** (`fix/confirmar-cu06`), **PR `#78` (`SUB-24` / `#66`)** y este PR (**`SUB-25` / `#67`**) en `main`.
  2. Cerrar en GitHub los issues ya cubiertos en `main` (`#58`, `#59`, `#64`) y los issues `mejora` evaluados en [retrospectiva.md](retrospectiva.md) (`#33`, `#34`, `#35`).
  3. Ejecutar **`SUB-27` (`#69`, Milton)**: validar `README.md` y `.env.example` finales con instalación limpia desde cero, depurar ramas remotas obsoletas y publicar la etiqueta **`v1.0`** un día antes de la sustentación.
