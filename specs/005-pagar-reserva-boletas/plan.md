# Plan técnico — CU-05: Pagar reserva y emitir boletas con código QR

> **Traza:** `CU-05`, `EAC-01`, `EAC-05`, `RT-01`, `RT-02`, `RT-04`, `RT-06`, `RN-02`, `ADR-001`, `ADR-005`, `ADR-006` *(reemplazado por `ADR-010`, `ADR-011`)*, `ADR-007`, `ADR-008`  
> **Revisión requerida:** Alejandro y Milton (Gerentes de desarrollo)  
> **Actualización de adaptadores (09/12/2026 — `ADR-010` y `ADR-011`):** Por falta de datos comerciales/legales de negocio requeridos por ePayco y Wompi, el equipo decidió reemplazar los adaptadores de pasarela por `AdaptadorStripeSandbox` (`PAYMENT_GATEWAY=stripe`) y `AdaptadorPasarelaSimulada` (`PAYMENT_GATEWAY=simulada`, respaldo operativo), implementados por **Milton (`@Molton321`)** en PR dedicado con **`0` cambios en `src/backend/hexagono/`**. Los componentes del núcleo de este plan permanecen inalterados.

## 1. Decisiones arquitectónicas que aplican
- **`ADR-001` (Aceptado):** El caso de uso `ServicioPagarReserva` depende exclusivamente de puertos (`PasarelaPago`, `ServicioMensajeria`, `GeneradorQR`, `Reloj`, repositorios); cero conocimiento de Stripe, ePayco, Wompi, Resend o Nodemailer.
- **`ADR-010` y `ADR-011` (Aceptados — reemplazan a `ADR-006`):** `AdaptadorStripeSandbox` (`PAYMENT_GATEWAY=stripe`) como pasarela principal y `AdaptadorPasarelaSimulada` (`PAYMENT_GATEWAY=simulada`) como segunda pasarela configurable y respaldo operativo (reemplazando `AdaptadorEpaycoSandbox` y `AdaptadorWompiSandbox`); cada `Pago` guarda su `proveedor` y referencia externa; bloqueo estricto si existe un pago `PENDIENTE` para la misma reserva.
- **`ADR-007` (Aceptado):** `AdaptadorGeneradorQR` produce la imagen QR y `AdaptadorResend` envía el correo al comprador con sus boletas y códigos QR.
- **`ADR-008` (Aceptado):** Vigencia de reserva y cierre de venta evaluados con `reloj.ahora()`.

## 2. Componentes por capa (según `docs/vistas/03-desarrollo.md`)

| Capa | Archivo planeado | Responsabilidad |
| :--- | :--- | :--- |
| `hexagono/dominio/` | `src/backend/hexagono/dominio/pago.ts` | Entidad `Pago`, `EstadoPago` (`PENDIENTE`, `APROBADO`, `RECHAZADO`, `REEMBOLSADO`), proveedor y referencia externa. |
| `hexagono/dominio/` | `src/backend/hexagono/dominio/boleta.ts` | Entidad `Boleta` (`id`, `reservaId`, `codigoUnico`, `imagenQR`, `fechaEmision`). |
| `hexagono/puertos/entrada/` | `src/backend/hexagono/puertos/entrada/pagar-reserva.ts` | Interfaz `PagarReserva` (`iniciarPago`, `confirmarResultado`) + DTOs simples. |
| `hexagono/puertos/salida/` | `repositorio-pagos.ts`, `repositorio-boletas.ts`, `pasarela-pago.ts`, `servicio-mensajeria.ts`, `generador-qr.ts` | Contratos de persistencia, pasarela intercambiable (`PasarelaPago` y `RegistroPasarelasPago`), notificaciones (`ServicioMensajeria`) y `GeneradorQR`. |
| `hexagono/aplicacion/` | `src/backend/hexagono/aplicacion/servicio-pagar-reserva.ts` | Implementa `PagarReserva` dentro de `ModuloPagosYBoletas`: valida vigencia, bloquea si hay pago `PENDIENTE`, crea cobro, y al aprobar emite `N` boletas con código criptográfico aleatorio + QR y notifica. |
| `adaptadores/salida/persistencia/` | `repositorio-pagos-pg.ts`, `repositorio-boletas-pg.ts` | Persistencia relacional con restricción única parcial en PostgreSQL para impedir dos pagos `PENDIENTE` simultáneos sobre una reserva. |
| `adaptadores/salida/pasarelas/` | `adaptador-stripe-sandbox.ts`, `adaptador-pasarela-simulada.ts` *(reemplazan `adaptador-epayco-sandbox.ts`)* | Implementan `PasarelaPago` para **Stripe Test Mode** (`PAYMENT_GATEWAY=stripe`, `ADR-010`) y **Pasarela Simulada** de respaldo (`PAYMENT_GATEWAY=simulada`, `ADR-011`) con traducción a `APROBADO`, `RECHAZADO`, `PENDIENTE` y reembolsos. |
| `adaptadores/salida/qr/` | `src/backend/adaptadores/salida/qr/adaptador-generador-qr.ts` | Implementa `GeneradorQR` usando `qrcode` (PNG / DataURL) y código aleatorio de >= 128 bits (`crypto.randomBytes` / `randomUUID`). |
| `adaptadores/salida/mensajeria/` | `src/backend/adaptadores/salida/mensajeria/adaptador-resend.ts` | Implementa `ServicioMensajeria` enviando correo real vía Resend con detalle del evento, códigos de boleta e imagen QR embebida/adjunta. |
| `adaptadores/entrada/http/` | `rutas-publicas-pagos.ts`, `rutas-webhooks-pagos.ts` | Expone `POST /api/reservas/:id/pagar`, `GET /api/pagos/:id/estado` y recepción de confirmaciones/webhooks por proveedor (`/api/webhooks/pagos/:proveedor`: `stripe` / `simulada`). |
| `configuracion/` | `src/backend/configuracion/fabrica-adaptadores.ts` | Selecciona pasarela y mensajería leyendo `PAYMENT_GATEWAY` y `MESSAGING_PROVIDER` de `.env` sin editar código. |
| `src/frontend/` | `src/frontend/src/paginas/comprador/PagoYBoletas.tsx` | Pantalla de pago desacoplada del proveedor (compatible con Stripe Test Mode y Pasarela Simulada vía API REST), manejo visual de estados (`PENDIENTE` bloqueando doble clic, `RECHAZADO` permitiendo reintento, `APROBADO` mostrando boletas y QR). |

## 3. Flujo de ejecución
1. Comprador inicia pago (`POST /api/reservas/:id/pagar`).
2. `ServicioPagarReserva` verifica con `reloj.ahora()` que la reserva esté `VIGENTE` (`ahora < fechaVencimiento`) y el evento no haya iniciado (`ahora < fechaHoraInicio`).
3. Verifica que no exista un `Pago` en estado `PENDIENTE` o `APROBADO` para esa reserva (si hay `PENDIENTE`, lanza `ErrorPagoPendienteEnCurso` → HTTP `409`).
4. Invoca `PasarelaPago.iniciarCobro(...)` obteniendo referencia y estado inicial (`PENDIENTE`, `APROBADO` o `RECHAZADO`) y registra el `Pago` con su `proveedor`.
5. Cuando el pago se confirma `APROBADO` dentro de vigencia: cambia `Reserva` a `CONFIRMADA`, genera 1 `Boleta` por cada cupo con código único aleatorio no consecutivo e imagen QR (`GeneradorQR`), persiste en `RepositorioBoletas` e invoca `ServicioMensajeria.enviarBoletas(...)`.

## 4. Cobertura de escenarios (`spec.md`)

| Escenario | Componentes que lo cubren |
| :--- | :--- |
| Pago aprobado emite boletas con código aleatorio + QR y notifica | `ServicioPagarReserva`, `Pago`, `Boleta`, `AdaptadorStripeSandbox` / `AdaptadorPasarelaSimulada`, `AdaptadorGeneradorQR`, `AdaptadorResend` / `AdaptadorNodemailer`, `RepositorioBoletasPG` |
| Pago rechazado mantiene reserva vigente para reintentar | `ServicioPagarReserva`, `Pago`, `Reserva` |
| Pago pendiente bloquea nuevo intento evitando doble pago | `ServicioPagarReserva`, restricción en `RepositorioPagosPG`, `PagoYBoletas.tsx` |
| Rechazo en reserva vencida o post-inicio | `ServicioPagarReserva`, puerto `Reloj`, `Reserva`, `Evento` |
| Intercambio por `.env` sin tocar núcleo (`EAC-01`) | Puertos `PasarelaPago` y `ServicioMensajeria`, `fabrica-adaptadores.ts`, `dependency-cruiser` (verificado plenamente en `IT-04`/`IT-05`) |

## 5. Fuera de alcance (MVP)
- Confirmación tardía con reembolso automático (`CU-06` en Iteración 2), segunda pasarela (`IT-04` en Iteración 2) y segundo adaptador de mensajería (`IT-05` en Iteración 2).
