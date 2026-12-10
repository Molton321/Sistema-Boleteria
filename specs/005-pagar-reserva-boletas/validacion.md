# Validación — CU-05: Pagar reserva y emitir boletas con código QR

> **Traza:** `CU-05`, `EAC-01`, `EAC-05`, `RT-02`, `RT-04`, `RT-06`, `RN-02`, `ADR-001`, `ADR-006` *(reemplazado por `ADR-010` y `ADR-011`)*, `ADR-007`, `ADR-008`  
> **Fecha de validación inicial:** 2026-12-06 · **Actualización de cierre `v1.0`:** 2026-12-09 (`IT-04` `#47`, `IT-05` `#48`, `IT-06` `#74`, `SUB-20` `#76`)  
> **Autor de implementación:** Alejandro (`@AlejoPress4`)  
> **Revisión y aprobación requerida:** Juan Manuel (`@Aguirre1124`, Gerente de calidad y proceso)  
> **Ramas auditadas:** `feat/cu05-pagar-reserva` (PR `#39`, `T-01`–`T-04`) y `feat/cu05-adaptadores-pago` (`T-05`–`T-08`)

---

## 1. Tabla de validación por escenario (`spec.md`)

| Escenario | Resultado | Evidencia verificable |
| :--- | :---: | :--- |
| **1. Pago aprobado dentro del plazo emite boletas con códigos aleatorios y QR enviados por mensajería** | **Cumple** | Ejecución real de `ServicioPagarReserva` (`src/backend/hexagono/aplicacion/servicio-pagar-reserva.ts`) con `RelojControlable` (+3 min dentro del plazo de 10 min), `AdaptadorEpaycoSandbox` y `AdaptadorGeneradorQR`: `estadoPago: "APROBADO"`, `proveedor: "epayco"`, `estadoReserva: "CONFIRMADA"`, `cantidadBoletas: 2`, códigos aleatorios de 128 bits no consecutivos (`BOL-2C1A889B70DA459C4F77BB455B5AC134`, `BOL-CF252DA800296BEE852206D14EA25388`), `qrValidos: true` (`data:image/png;base64,...`, `qrcode`) y `notificacionesEnviadas: 1`. *(Nota: el envío HTTP real a Resend se verifica al configurar `RESEND_API_KEY` en `.env`, `R-03`).* |
| **2. Pago rechazado mantiene la reserva vigente y permite reintentar dentro de los 10 minutos** | **Cumple** | Ejecución real con `RelojControlable` (+2 min): `estadoPrimerPago: "RECHAZADO"`, `estadoReservaTrasRechazo: "VIGENTE"`, `conservaVencimiento: true`, `segundoIntentoPermitido: true` (nuevo `pagoId` en estado `PENDIENTE`). En frontend `PagoYBoletas.tsx` re-habilita el botón *Reintentar pago* al recibir `RECHAZADO`. |
| **3. Pago pendiente bloquea nuevos intentos de pago sobre la misma reserva para evitar doble pago** | **Cumple** | Ejecución real al invocar `iniciarPago` por segunda vez con un pago `PENDIENTE`: lanza `ErrorConflictoDominio` (`codigo: "CONFLICTO"`, traducido a HTTP `409` por `middlewareErrores`, mensaje `"Ya existe un pago pendiente o aprobado en curso para esta reserva."`). En persistencia, `RepositorioPagosPG.guardar()` bloquea la fila de `reservas` con `SELECT ... FOR UPDATE` para impedir carreras concurrentes. En frontend, `PagoYBoletas.tsx` deshabilita el botón y el input mientras `estado === "PENDIENTE"`. |
| **4. Rechazar intento de pago sobre una reserva vencida o después de la hora de inicio del evento** | **Cumple** | Ejecución real con `RelojControlable`: **(a)** al adelantar `+11 min`, lanza `ErrorReglaNegocio` (`codigo: "REGLA_NEGOCIO"` → HTTP `422`, `"La reserva venció y no puede ser pagada."`) y marca la reserva en `VENCIDA` (`DT-04`); **(b)** al adelantar hasta `19:00` (hora de inicio del evento), lanza `ErrorReglaNegocio` (`"La venta de boletas está cerrada porque el evento ya alcanzó su hora de inicio."`), sin invocar la pasarela. |
| **5. Intercambio de pasarela de pago y servicio de mensajería sin modificar el núcleo (`EAC-01`)** | **Cumple** *(cerrado en `v1.0`)* | **Fase inicial (2026-12-06):** `crearRegistroPasarelas("epayco")` y `crearServicioMensajeria("resend")` con `0` cambios en `hexagono/` en `T-05`–`T-07`. **Cierre Iteración 2 (2026-12-09):** `IT-04` (PR `#47`, Wompi), `IT-05` (PR `#48`, `MESSAGING_PROVIDER=resend` ↔ `nodemailer`) e `IT-06` (PR `#74`, reemplazo por `PAYMENT_GATEWAY=stripe` ↔ `simulada`, `ADR-010`/`ADR-011`) entraron a `main` con **`0` archivos modificados en `src/backend/hexagono/`** verificados por `git diff --stat` y `dependency-cruiser` (`72` módulos, `204` dependencias, **`0` violaciones**). |

---

## 2. Verificación de la regla de dependencia y puerto `Reloj`

1. **`dependency-cruiser` (`npm --prefix src/backend run arch:check`):**
   ```text
   ✔ no dependency violations found (41 modules, 100 dependencies cruised)
   ```
2. **Compilación estricta TypeScript y build de producción:**
   - Backend (`npm --prefix src/backend run typecheck && npm --prefix src/backend run build`): **0 errores**.
   - Frontend (`npm --prefix src/frontend run typecheck && npm --prefix src/frontend run build`): **0 errores** (`dist/assets/index-*.css` y `dist/assets/index-*.js` generados con Vite en 280 ms).
3. **Verificación de núcleo limpio y puerto `Reloj` (`ADR-008`):**
   - Comando ejecutado:
     ```bash
     grep -rn -E "adaptadores|express|pg|epayco|resend|new Date\([[:space:]]*\)|Date\.now" src/backend/hexagono/
     ```
   - Resultado: **0 coincidencias** (`GREP_OK`).
   - En `RepositorioPagosPG` y `RepositorioBoletasPG`: **0 usos de `NOW()`** en SQL; todas las fechas provienen de las entidades del dominio construidas con `reloj.ahora()`.

---

## 3. Verificación del glosario y Clean Code / SOLID

- **Glosario (`docs/arquitectura.md` sección 10):** se respetaron exactamente los términos `Pago`, `EstadoPago` (`PENDIENTE`, `APROBADO`, `RECHAZADO`, `REEMBOLSADO`), `Boleta`, `Reserva`, `EstadoReserva`, `PasarelaPago`, `RegistroPasarelasPago`, `ServicioMensajeria`, `GeneradorQR`, `Reloj`. Sin sinónimos prohibidos (`Ticket`, etc.).
- **Componentes documentados (`docs/vistas/03-desarrollo.md`):** todos los archivos implementados coinciden con `specs/005-pagar-reserva-boletas/plan.md` y `tasks.md`.
- **Clean Code y SOLID:** una responsabilidad/clase principal por archivo, inyección de dependencias por constructor en `ServicioPagarReserva`, SRP entre generación de QR (`AdaptadorGeneradorQR`) y transporte de notificación (`AdaptadorResend`), y frontend SPA desacoplado sin duplicación de reglas de negocio.

---

## 4. Hallazgos y cierre de acciones pendientes (`v1.0`)

1. **Integración con `RepositorioReservasPG` (`SUB-09` de Milton) — RESUELTO (`2bc8f8c`, PR `#40`/`#46`):** `src/backend/main.ts` usa directamente `new RepositorioReservasPG(pool)` compartido entre `CU-04`, `CU-05` y `CU-06`.
2. **Cambio de pasarelas por bloqueo comercial (`R-02`) — RESUELTO (`ADR-010`, `ADR-011`, PR `#52`, PR `#74`, PR `#76`):** ePayco y Wompi fueron reemplazados en `IT-06` por **Stripe Test Mode** (`PAYMENT_GATEWAY=stripe`) y **Pasarela Simulada** (`PAYMENT_GATEWAY=simulada`, con pantalla `/pasarela-simulada`) sin modificar el núcleo (`0` cambios en `src/backend/hexagono/`).
3. **Cierre total de Escenario 5 (`EAC-01`) — RESUELTO (`PR #47`, `PR #48`, `PR #74`):** comprobado el intercambio `stripe` ↔ `simulada` y `resend` ↔ `nodemailer` editando únicamente `.env`, con `0` archivos modificados en `src/backend/hexagono/` y `0` violaciones en `dependency-cruiser`.
