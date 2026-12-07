# Tareas — CU-05: Pagar reserva y emitir boletas con código QR

> **Orden:** de adentro hacia afuera. 1 sesión = 1 tarea = 1 commit con ID `T-XX`. Total estimado: `5.5 h` (agrupado en 2 sub-issues <= 4 h en GitHub Projects).

- [x] **T-01:** Crear entidades `Pago` (`EstadoPago` + `proveedor`) y `Boleta` en el dominio (`0.5 h`)
  - **Archivos:** `src/backend/hexagono/dominio/pago.ts`, `src/backend/hexagono/dominio/boleta.ts`
  - **Escenarios:** Pago aprobado, rechazado, pendiente y emisión de boletas
  - **Depende de:** `CU-04` (`T-03`)

- [x] **T-02:** Definir puerto de entrada `PagarReserva` y puertos de salida `RepositorioPagos`, `RepositorioBoletas`, `PasarelaPago`, `ServicioMensajeria` y `GeneradorQR` (`0.75 h`)
  - **Archivos:** `src/backend/hexagono/puertos/entrada/pagar-reserva.ts`, `src/backend/hexagono/puertos/salida/repositorio-pagos.ts`, `src/backend/hexagono/puertos/salida/repositorio-boletas.ts`, `src/backend/hexagono/puertos/salida/pasarela-pago.ts`, `src/backend/hexagono/puertos/salida/servicio-mensajeria.ts`, `src/backend/hexagono/puertos/salida/generador-qr.ts`
  - **Escenarios:** Todos los escenarios de `CU-05`, incluyendo `EAC-01`
  - **Depende de:** `T-01`

- [ ] **T-03:** Implementar caso de uso `ServicioPagarReserva` (bloqueo de pago pendiente, vigencia por `Reloj`, emisión de boletas con QR y envío por mensajería) (`1.0 h`)
  - **Archivos:** `src/backend/hexagono/aplicacion/servicio-pagar-reserva.ts`
  - **Escenarios:** Aprobado, rechazado, pendiente sin doble pago, reserva vencida / venta cerrada
  - **Depende de:** `T-02`, `IT-02`

- [ ] **T-04:** Implementar `RepositorioPagosPG`, `RepositorioBoletasPG` y `AdaptadorGeneradorQR` (código >= 128 bits no consecutivo + QR PNG) (`0.75 h`)
  - **Archivos:** `src/backend/adaptadores/salida/persistencia/repositorio-pagos-pg.ts`, `src/backend/adaptadores/salida/persistencia/repositorio-boletas-pg.ts`, `src/backend/adaptadores/salida/qr/adaptador-generador-qr.ts`
  - **Escenarios:** Persistencia sin doble pago pendiente, códigos aleatorios y QR (`EAC-05`)
  - **Depende de:** `T-02`, `IT-01`

- [ ] **T-05:** Implementar `AdaptadorEpaycoSandbox` y `AdaptadorResend` + fábrica dirigida por `.env` (`1.0 h`)
  - **Archivos:** `src/backend/adaptadores/salida/pasarelas/adaptador-epayco-sandbox.ts`, `src/backend/adaptadores/salida/mensajeria/adaptador-resend.ts`, `src/backend/configuracion/fabrica-adaptadores.ts`
  - **Escenarios:** Cobro ePayco Sandbox, envío Resend con QR, selección por `.env` (`EAC-01`)
  - **Depende de:** `T-02`, `IT-01`

- [ ] **T-06:** Implementar `rutas-publicas-pagos.ts`, `rutas-webhooks-pagos.ts` y cableado en `main.ts` (`0.5 h`)
  - **Archivos:** `src/backend/adaptadores/entrada/http/rutas-publicas-pagos.ts`, `src/backend/adaptadores/entrada/http/rutas-webhooks-pagos.ts`, `src/backend/main.ts`
  - **Escenarios:** Todos los escenarios de `CU-05`
  - **Depende de:** `T-03`, `T-04`, `T-05`

- [ ] **T-07:** Implementar pantalla `PagoYBoletas.tsx` en el frontend (flujo ePayco Sandbox, bloqueo visual en pendiente, reintento en rechazo y visualización de boletas QR) (`0.5 h`)
  - **Archivos:** `src/frontend/src/paginas/comprador/PagoYBoletas.tsx`
  - **Escenarios:** Flujo web completo de pago y recepción de boletas
  - **Depende de:** `T-06`

- [ ] **T-08:** Validar escenario por escenario (ePayco Sandbox, Resend, QR y regla de dependencia) y generar `validacion.md` (`0.5 h`)
  - **Archivos:** `specs/005-pagar-reserva-boletas/validacion.md`
  - **Escenarios:** Todos los escenarios de `CU-05` + `npx depcruise` con 0 violaciones
  - **Depende de:** `T-07`
