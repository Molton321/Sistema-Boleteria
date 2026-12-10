# Planeación de la iteración 2

Fecha: 03/12/2026 · Duración: 1 semana (hasta cierre `v1.0` un día antes de la sustentación)  
Lidera: **Juan Manuel** (Gerente de planeación, `@Aguirre1124`) · Convoca: **Alejandro** (Líder de equipo, `@AlejoPress4`)  
Asisten: **Alejandro** (`@AlejoPress4`), **Juan Manuel** (`@Aguirre1124`) y **Milton** (`@Molton321`)

---

## 1. Objetivo de la iteración

Completar el producto MVP funcional de principio a fin (administración de eventos + flujo completo de comprador con reservas atómicas `FOR UPDATE`, pago ePayco Sandbox y emisión de boletas QR por Resend), integrar y demostrar el **intercambio por `.env` de la segunda pasarela Sandbox — Wompi Sandbox (`IT-04`) — y del segundo servicio de mensajería — SMTP / Nodemailer (`IT-05`) — con `0` archivos modificados en `src/backend/hexagono/`**, cubrir confirmación tardía (`CU-06` / `EAC-03`), actualizar `docs/arquitectura.md` y `docs/USO_IA.md`, y cerrar el proyecto con la etiqueta **`v1.0`**.

---

## 2. Capacidad del equipo (`RN-01`) y análisis de arrastres

- **Capacidad neta base de la Iteración 2 (`planeacion.md` Iter. 1):** **`27.0 h`** (`9.0 h` netas por integrante, descontando `3 h` de ceremonias y `6 h` de margen de imprevistos).
- **Diagnóstico honesto de alcance vs. capacidad:**
  - Arrastres funcionales pendientes de Iteración 1 (`CU-09`, `CU-01`, `CU-02`, `CU-03`, `SUB-09` de `CU-04` y `CU-05`): **`16.0 h`** *(asumiendo PR `#31` de `SUB-08` ya implementado y solo pendiente de revisión/merge)*.
  - Ítems no negociables de arquitectura en Iteración 2 (`IT-04` segunda pasarela + `IT-05` segunda mensajería por `.env`): **`6.0 h`**.
  - Resto del backlog original de Iteración 2 (`CU-06` `4.0 h` + `CU-07` `4.5 h` + `CU-08` `2.5 h`): **`11.0 h`**.
  - **Total si entrara todo sin recorte:** `33.0 h` (excede las `27.0 h` base en `6.0 h`).

> **Regla de capacidad cumplida (`Diapositiva 8`):** para no violar `planeado <= capacidad`, el plan comprometido selecciona **`25.5 h` de `27.0 h`** (`1.5 h` de holgura para cierre `v1.0` e issues `mejora`), priorizando lo exigido por la matriz de `docs/drivers.md` y el `60 %` de rúbrica crítica (arquitectura en código + producto funcional end-to-end + `EAC-01`/`EAC-02`/`EAC-03`).  
> *Nota de equipo:* si al confirmar este acta los 3 integrantes acuerdan ampliar dedicación en la semana final (a `11.5 h` netas c/u = `34.5 h`), se promueven los ítems condicionales `CU-07` (`#11`) y `CU-08` (`#12`) manteniendo `planeado <= capacidad`.

---

## 3. Ítems seleccionados para la Iteración 2

| Issue | Ref. Backlog | Ítem | Tipo / Origen | Prioridad (`drivers.md`) | Estimación (h) |
| :--- | :--- | :--- | :--- | :--- | :---: |
| `#4` | `CU-09` | Autenticar organizador (login JWT y middleware administrativo; **`T-01`–`T-07` completos en PR `#32`**) | Caso de uso *(arrastre Iter. 1)* | Hacer ya | `2.0 h` |
| `#5` | `CU-01` | Gestionar evento y localidades en borrador *(**`T-01`–`T-08` completos en `feat/cu01-gestionar-evento`**, pendiente PR)* | Caso de uso *(arrastre Iter. 1)* | Hacer ya | `3.0 h` |
| `#6` | `CU-02` | Publicar evento en cartelera *(**`T-01`–`T-05` completos en `feat/cu02-publicar-evento`**, pendiente PR)* | Caso de uso *(arrastre Iter. 1)* | Hacer ya | `1.5 h` |
| `#7` | `CU-03` | Consultar cartelera y cupo disponible *(**`T-01`–`T-06` completos en `feat/cu03-consultar-cartelera`**, pendiente PR)* | Caso de uso *(arrastre Iter. 1)* | Hacer ya | `2.0 h` |
| `#8` | `CU-04` | Completar reservas (`SUB-09`: `RepositorioReservasPG` `FOR UPDATE`, HTTP, UI y validación; `SUB-08` en PR `#31`) | Caso de uso Primario *(arrastre Iter. 1)* | Atender primero | `2.0 h` |
| `#9` | `CU-05` | Pagar reserva con ePayco Sandbox y emitir boletas QR con Resend *(PRs `#39` y `#40` abiertos para revisión)* | Caso de uso Primario *(arrastre Iter. 1)* | Atender primero | `5.5 h` |
| `#13` | `IT-04` | Integrar segunda pasarela Sandbox (**Wompi Sandbox**) vía `.env` (`PAYMENT_GATEWAY=wompi`) con **`0` cambios en `hexagono/`** | Técnico (`RT-02`, `EAC-01`) | Atender primero | `3.5 h` |
| `#14` | `IT-05` | Integrar segundo servicio de mensajería (**SMTP / Nodemailer**) vía `.env` (`MESSAGING_PROVIDER=nodemailer`) con **`0` cambios en `hexagono/`** | Técnico (`RT-02`, `EAC-01`) | Atender primero | `2.5 h` |
| `#10` | `CU-06` | Procesar confirmación tardía de pago con reembolso automático (`EAC-03`) | Caso de uso Primario | Atender primero | `3.5 h` |
| **Total** | **9 ítems (7 casos de uso + 2 técnicos)** | | | | **`25.5 h / 27.0 h`** |

### Ítems condicionales (entran solo si se libera holgura o se amplía capacidad acordada)
- `#11` `CU-07` — Cancelar evento publicado con reembolsos por el mismo medio y notificación (`4.5 h`)
- `#12` `CU-08` — Consultar mis reservas y boletas con QR (`2.5 h`)

---

## 4. Tareas (sub-issues <= 4 h) y balance de carga por integrante

| Sub-issue | Ítem padre | Alcance de tareas (`tasks.md` / técnico) | Responsable | Estimación (h) |
| :--- | :--- | :--- | :--- | :---: |
| `SUB-09` (`#23`) | `#8` (`CU-04`) | **Prioridad #1:** `RepositorioReservasPG` (`SELECT ... FOR UPDATE`), `rutas-publicas-reservas.ts`, `FormularioReserva.tsx` y `validacion.md` (`T-06` a `T-09`) tras merge de PR `#31` | Milton | `2.0 h` |
| `SUB-12` *(crear)* | `#13` (`IT-04`) | `AdaptadorWompiSandbox` (**Wompi Sandbox**) + registro en `fabrica-adaptadores.ts` (`PAYMENT_GATEWAY=wompi`) + `.env.example` + evidencia `git show --stat` (`0` cambios en `hexagono/`) | Milton | `3.5 h` |
| `SUB-13` *(crear)* | `#14` (`IT-05`) | `AdaptadorNodemailer` (**SMTP / Nodemailer**) + selección por `MESSAGING_PROVIDER=nodemailer` + `.env.example` + evidencia `git show --stat` (`0` cambios en `hexagono/`) + cierre Soporte (`README.md`, `v1.0`) | Milton | `2.5 h` |
| `SUB-04` (`#18`) | `#4` (`CU-09`) | `T-01` a `T-07` de `specs/009-autenticar-organizador/tasks.md` + `validacion.md` (**en revisión en PR `#32`**) | Juan Manuel | `2.0 h` |
| `SUB-05` (`#19`) | `#5` (`CU-01`) | `T-01` a `T-08` de `specs/001-gestionar-evento-borrador/tasks.md` + `validacion.md` (**en rama `feat/cu01-gestionar-evento`, pendiente PR**) | Juan Manuel | `3.0 h` |
| `SUB-06` (`#20`) | `#6` (`CU-02`) | `T-01` a `T-05` de `specs/002-publicar-evento/tasks.md` + `validacion.md` (**en rama `feat/cu02-publicar-evento`, pendiente PR**) | Juan Manuel | `1.5 h` |
| `SUB-07` (`#21`) | `#7` (`CU-03`) | `T-01` a `T-06` de `specs/003-consultar-cartelera/tasks.md` + `validacion.md` (**en rama `feat/cu03-consultar-cartelera`, pendiente PR**) | Juan Manuel | `2.0 h` |
| `SUB-10` (`#24`) | `#9` (`CU-05`) | Dominio `Pago`/`Boleta`, puertos, `ServicioPagarReserva`, repos PG y `AdaptadorGeneradorQR` (`T-01` a `T-04`, **en revisión en PR `#39`**) | Alejandro | `3.0 h` |
| `SUB-11` (`#25`) | `#9` (`CU-05`) | `AdaptadorEpaycoSandbox`, `AdaptadorResend`, `fabrica-adaptadores.ts`, HTTP/webhooks, `PagoYBoletas.tsx` y `validacion.md` (`T-05` a `T-08`, **en revisión en PR `#40`**) | Alejandro | `2.5 h` |
| `SUB-14` *(crear)* | `#10` (`CU-06`) | Especificación SDD (`spec.md`, `plan.md`, `tasks.md`), `Reembolso`, `ServicioProcesarConfirmacionPago`, webhook tardío y `validacion.md` (`EAC-03`) | Alejandro | `3.5 h` |

### Resumen de carga por integrante (objetivo `<= 9.0 h`, ningún sub-issue `> 4.0 h`)
- **Milton (`@Molton321`):** `2.0 + 3.5 + 2.5 = 8.0 h` *(1.0 h reservada para soporte: `README.md`, `.env.example`, revisiones PR y etiqueta `v1.0` un día antes de la sustentación).*
- **Juan Manuel (`@Aguirre1124`):** `2.0 + 3.0 + 1.5 + 2.0 = 8.5 h` *(0.5 h reservada para revisiones de `validacion.md`, tablero y retrospectiva final).*
- **Alejandro (`@AlejoPress4`):** `3.0 + 2.5 + 3.5 = 9.0 h` *(incluye coordinación de Daily, cierre de `revision.md`, actualización de `arquitectura.md`/`USO_IA.md` y preparación de sustentación).*
- **Holgura global:** `1.5 h` (`25.5 h / 27.0 h`).

---

## 5. Riesgos identificados para la Iteración 2

| Riesgo | Responsable de seguimiento | Acción preventiva |
| :--- | :--- | :--- |
| Acumulación de arrastres funcionales de Iteración 1 (`R-01`). | Juan Manuel (Planeación) y Alejandro (Líder) | Aplicar cortes diarios con PRs pequeños e integrados desde el día 1; punto de control obligatorio el día 3 para reasignar `SUB-07` si hace falta. |
| Credenciales o webhooks locales de pasarelas de pago (`R-02`). | Alejandro y Milton (Desarrollo) | **Decisión actualizada el 09/12/2026 ([cambio-pasarelas.md](cambio-pasarelas.md), `ADR-010`, `ADR-011`):** por falta de datos comerciales de negocio requeridos por ePayco y Wompi, se migra a **Stripe Test Mode** (`PAYMENT_GATEWAY=stripe`) + **Pasarela Simulada** (`PAYMENT_GATEWAY=simulada`, respaldo offline implementada por Milton) con `0` cambios en `hexagono/`. |
| Restricción de destinatarios en Resend gratuito (`R-03`). | Milton (Soporte) | **Decisión confirmada: SMTP / Nodemailer (`IT-05`).** Mantener correos autorizados en `ScriptDatosDemo` para Resend y habilitar `AdaptadorNodemailer` (`MESSAGING_PROVIDER=nodemailer`) para envío SMTP sin bloqueo de dominio propio. |
| Contaminación del núcleo al integrar `IT-04` e `IT-05` (`R-04`). | Juan Manuel (Calidad y proceso) | Verificar `git diff --stat` (`0` archivos en `src/backend/hexagono/`) y `npm run arch:check` (`0 violations`) antes de aprobar los PRs de `IT-04` e `IT-05`. |

---

## 6. Compromiso del equipo y verificación de mejoras de Retrospectiva 1

El equipo se compromete a:
1. Mantener **1 commit por tarea `T-xx`**, **PRs pequeños apuntando a la rama base correcta** y revisión obligatoria por un integrante distinto al autor con `Closes #<n>`.
2. Verificar al cierre los **4 issues con etiqueta `mejora`** derivados de [iteracion-01/retrospectiva.md](../iteracion-01/retrospectiva.md): `#33`, `#34`, `#35` y `#36`.
3. Entregar cada caso de uso construido con sus **4 archivos SDD completos** (`spec.md`, `plan.md`, `tasks.md`, `validacion.md`), actualizar `docs/arquitectura.md` y `docs/USO_IA.md`, y crear la etiqueta **`v1.0` un día antes de la sustentación**.

**Firman:** Alejandro (Líder / Desarrollo) · Juan Manuel (Planeación / Calidad y proceso) · Milton (Soporte / Desarrollo)

---

## 7. Actualización de alcance técnico — Reunión extraordinaria del 09/12/2026

En reunión extraordinaria convocada por el Líder (**Alejandro**, `@AlejoPress4`), el equipo revisó el bloqueo comercial para habilitar cuentas sandbox de **ePayco** y **Wompi** (exigencia de datos legales/comerciales de negocio de los cuales el equipo estudiantil no dispone) y acordó reemplazar ambas pasarelas manteniendo **0 cambios en `src/backend/hexagono/`**:
- **Pasarela principal:** **Stripe (Test Mode)** (`PAYMENT_GATEWAY=stripe`, [ADR-010](../../adr/ADR-010-reemplazo-pasarela-principal-stripe.md)).
- **Segunda pasarela y respaldo operativo:** **Pasarela Simulada** (`PAYMENT_GATEWAY=simulada`, [ADR-011](../../adr/ADR-011-segunda-pasarela-simulada-respaldo.md)).
- **Implementación de código:** asignada a **Milton (`@Molton321`)** en PR dedicado. Detalle completo en [cambio-pasarelas.md](cambio-pasarelas.md).
