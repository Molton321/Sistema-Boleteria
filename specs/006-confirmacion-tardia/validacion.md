# Validación — CU-06: Procesar confirmación tardía de pago

> **Traza:** `CU-06`, `EAC-03`, `EAC-01`, `EAC-05`, `RT-02`, `RT-04`, `RN-02`, `ADR-001`, `ADR-005`, `ADR-006`, `ADR-007`, `ADR-008`, `ESC-03`  
> **Fecha de validación:** 2026-12-09  
> **Autor de implementación:** Alejandro (`@AlejoPress4`)  
> **Revisión y aprobación requerida:** Juan Manuel (`@Aguirre1124`, Gerente de calidad y proceso)  
> **Rama auditada:** `feat/cu06-confirmacion-tardia` (`T-01`–`T-07`)

---

## 1. Tabla de validación por escenario (`spec.md`)

| Escenario | Resultado | Evidencia verificable |
| :--- | :---: | :--- |
| **1. Confirmación tardía aprobada con cupo disponible antes de la hora de inicio del Evento confirma la compra** | **Cumple** | Ejecución real de `ServicioProcesarConfirmacionPago` (`src/backend/hexagono/aplicacion/servicio-procesar-confirmacion-pago.ts`) con `RelojControlable` adelantado `+15 min` (18:15, reserva vencida a 18:10, inicio 19:00, aforo 10, 3 cupos libres) y `AdaptadorGeneradorQR`: `estado: "APROBADO"`, `confirmacionTardia: true`, `reserva: "CONFIRMADA"`, `boletas: 2` (`BOL-BFCDC8E2612CFC0BDAE974E9AF992F14`, `BOL-ADAD92E11F4AEA78D4300DB1EF93396F`), `qrOk: true` (`data:image/png;base64,...`) y `correos: 1`. En persistencia, `RepositorioPagosPG.ejecutarConBloqueoCupoConfirmacionTardia` bloquea la localidad con `SELECT ... FOR UPDATE` evaluando `fecha_vencimiento > $ahora` sin `NOW()`. |
| **2. Confirmación tardía aprobada sin cupo disponible dispara Reembolso automático y notificación (`EAC-03`)** | **Cumple** | Ejecución real con `RelojControlable` (`+15 min`, aforo 4, solo 1 cupo libre para reserva de 2): `estado: "REEMBOLSADO"`, `confirmacionTardia: true`, `reserva: "VENCIDA"`, `boletas: 0`, `reembolso: { proveedor: "epayco", referenciaReembolso: "REF-EPAYCO-488F75D08B4D", valorCop: 30000, motivo: "CONFIRMACION_TARDIA", estado: "COMPLETADO", fechaSolicitud: "2026-12-10T23:15:00.000Z" }` y `correosReembolso: 1`. `0` pagos aprobados sin boleta ni reembolso. |
| **3. Confirmación tardía aprobada desde o después de la hora de inicio del Evento dispara Reembolso automático (`EAC-03`)** | **Cumple** | Ejecución real con `RelojControlable` adelantado `+60 min` (exactamente 19:00, con 10 cupos libres): `estado: "REEMBOLSADO"`, `confirmacionTardia: true`, `reserva: "VENCIDA"`, `boletas: 0`, `reembolso: { proveedor: "epayco", referenciaReembolso: "REF-EPAYCO-C3D9E683ECCE", valorCop: 20000, motivo: "CONFIRMACION_TARDIA", estado: "COMPLETADO", fechaSolicitud: "2026-12-11T00:00:00.000Z" }` y `correosReembolso: 1`. |
| **4. Reembolso automático usa siempre el proveedor original del Pago aunque cambie la Pasarela de pago activa** | **Cumple** | Ejecución real con `crearRegistroPasarelas("wompi")` (pasarela activa = `wompi`) sobre un pago registrado originalmente con `proveedor: "epayco"` sin cupo: `estado: "REEMBOLSADO"`, `proveedorReembolso: "epayco"`, `refReembolso: "REF-EPAYCO-B460FA913F9A"` y `correosReembolso: 1`. Verificado cumplimiento estricto de `ADR-006`. |
| **5. Confirmación tardía sobre un Evento CANCELADO dispara Reembolso automático y notificación** | **Cumple** | Ejecución real sobre evento en estado `CANCELADO` y reserva `ANULADA`: `estado: "REEMBOLSADO"`, `boletas: 0`, `reembolso: "COMPLETADO"` (`REF-EPAYCO-693DEF6F5E7C`) y `correosReembolso: 1`. |
| **6. Confirmación aprobada dentro del plazo de 10 minutos y antes del inicio del Evento confirma normalmente** | **Cumple** | Ejecución real con `RelojControlable` (`+5 min`) y proveedor `wompi`: `estado: "APROBADO"`, `confirmacionTardia: false`, `reserva: "CONFIRMADA"`, `boletas: 2` y `correos: 1`. |
| **7. Confirmación rechazada actualiza el Pago sin emitir Boletas ni generar Reembolso** | **Cumple** | Ejecución real en ambos casos: **(a)** a tiempo (`+5 min`): `pago: "RECHAZADO"`, `reserva: "VIGENTE"`, `boletas: 0`, `reembolso: false`; **(b)** tardía (`+15 min`): `pago: "RECHAZADO"`, `reserva: "VENCIDA"`, `boletas: 0`, `reembolso: false`. |
| **8. Confirmación duplicada sobre un Pago ya finalizado es idempotente** | **Cumple** | Re-ejecución de webhook sobre pago ya `APROBADO` mantiene `boletasTotal: 2` sin duplicar boletas; re-ejecución sobre pago ya `REEMBOLSADO` mantiene `reembolsosTotal: 1` sin disparar segundo reembolso. |

---

## 2. Verificación de la regla de dependencia y puerto `Reloj`

1. **`dependency-cruiser` (`npm --prefix src/backend run arch:check`):**
   ```text
   ✔ no dependency violations found (69 modules, 191 dependencies cruised)
   ```
2. **Compilación estricta TypeScript y builds:**
   - Backend (`npm --prefix src/backend run typecheck && npm --prefix src/backend run build`): **0 errores**.
   - Frontend (`npm --prefix src/frontend run typecheck && npm --prefix src/frontend run build`): **0 errores** (`dist/` generado en `273 ms`).
3. **Núcleo limpio y puerto `Reloj` (`ADR-008`):**
   - `grep -rn -E "adaptadores|express|pg|epayco|wompi|resend|nodemailer|jsonwebtoken|bcrypt|qrcode|new Date\([[:space:]]*\)|Date\.now" src/backend/hexagono/`: **0 coincidencias**.
   - `grep -in "NOW()" src/backend/adaptadores/salida/persistencia/repositorio-pagos-pg.ts`: **0 coincidencias**.

---

## 3. Verificación del glosario y Clean Code / SOLID

- **Glosario (`docs/arquitectura.md` sección 10):** uso estricto de `Reembolso`, `Pago`, `EstadoPago`, `Reserva`, `EstadoReserva`, `Boleta`, `Localidad`, `Evento`, `Reloj`, `RegistroPasarelasPago` y `ServicioMensajeria`.
- **Coherencia con `docs/vistas/03-desarrollo.md`:** 0 puertos inventados; `RepositorioPagosConReembolso` extiende `RepositorioPagos` por segregación de interfaces (ISP) dentro de `repositorio-pagos.ts` y `rutas-webhooks-pagos.ts` delega en `ProcesarConfirmacionPago` manteniendo verificación criptográfica de firmas de ePayco y Wompi.
- **Tolerancia a fallos (`DT-01`):** fallos de `ServicioMensajeria` se registran en log sin revertir boletas emitidas ni reembolsos persistidos.

---

## 4. Hallazgos y observaciones

- `AdaptadorEpaycoSandbox.solicitarReembolso()` registra la referencia de reembolso en modo sandbox (`REF-EPAYCO-...`) conforme a la limitación documentada en `ADR-006` (`R-02`). La orquestación de dominio, persistencia en `reembolsos`, selección de proveedor original por `RegistroPasarelasPago` y notificación por `ServicioMensajeria` operan de principio a fin sin depender de `PAYMENT_GATEWAY` activo.
