# Plan técnico — CU-06: Procesar confirmación tardía de pago

> **Traza:** `CU-06`, `EAC-03`, `EAC-01`, `EAC-05`, `RT-01`, `RT-02`, `RT-04`, `RN-02`, `ADR-001`, `ADR-005`, `ADR-006`, `ADR-007`, `ADR-008`, `ESC-03`  
> **Revisión requerida:** Alejandro y Milton (Gerentes de desarrollo)

## 1. Decisiones arquitectónicas que aplican
- **`ADR-001` (Aceptado):** `ServicioProcesarConfirmacionPago` vive en `hexagono/aplicacion/` (`ModuloPagosYBoletas`) y depende únicamente de puertos (`RepositorioPagos`, `RepositorioReservas`, `RepositorioBoletas`, `RegistroPasarelasPago`, `ServicioMensajeria`, `GeneradorQR`, `Reloj`), sin importar Express, `pg` ni SDKs de pasarela/mensajería.
- **`ADR-005` (Aceptado):** La verificación de cupo disponible en confirmación tardía y la persistencia de `Reembolso` en la tabla `reembolsos` (`001_esquema_inicial.sql`) usan PostgreSQL 16 con bloqueo pesimista por fila `SELECT ... FOR UPDATE` sobre `localidades` dentro de `RepositorioPagosPG`.
- **`ADR-006` (Aceptado):** Ante confirmación tardía sin cupo, post-inicio o en evento cancelado, el sistema resuelve la pasarela mediante `RegistroPasarelasPago.obtenerPorProveedor(pago.proveedor)` para reembolsar **siempre por el mismo medio original**, incluso si `PAYMENT_GATEWAY` en `.env` cambió.
- **`ADR-007` (Aceptado):** Las notificaciones de boletas QR (`enviarBoletas`) y de reembolso automático (`notificarReembolsoTardio`) salen por el puerto `ServicioMensajeria`, respetando `DT-01` (un fallo de envío se registra en log sin revertir boletas ni reembolsos ya confirmados).
- **`ADR-008` (Aceptado):** Tanto la evaluación de vencimiento (`ahora >= reserva.fechaVencimiento`), el cierre de venta (`ahora >= evento.fechaHoraInicio`), el cálculo de cupo vigente en SQL (`fecha_vencimiento > $ahora`) como la fecha de solicitud del `Reembolso` provienen exclusivamente de `reloj.ahora()`.

## 2. Componentes por capa (según `docs/vistas/03-desarrollo.md`)

> **Coherencia arquitectónica:** Todos los componentes y puertos utilizados existen en `docs/vistas/03-desarrollo.md` y `docs/diagramas/secuencias/cu06-confirmacion-tardia.puml` (no se inventan puertos nuevos: la persistencia de `Reembolso` y la consulta atómica de cupo para confirmación tardía se alojan en el puerto existente `RepositorioPagos`).

| Capa | Archivo planeado | Responsabilidad |
| :--- | :--- | :--- |
| `hexagono/dominio/` | `src/backend/hexagono/dominio/reembolso.ts` | Entidad `Reembolso` (`id`, `pagoId`, `proveedor`, `referenciaReembolso`, `valorCop`, `motivo`, `estado`, `fechaSolicitud`) con invariantes puras (`CONFIRMACION_TARDIA` / `CANCELACION_EVENTO`, `SOLICITADO` / `COMPLETADO` / `FALLIDO`). |
| `hexagono/dominio/` | `src/backend/hexagono/dominio/pago.ts` | Agregar consulta de estado `estaReembolsado(): boolean` conservando transiciones `PENDIENTE → APROBADO → REEMBOLSADO`. |
| `hexagono/puertos/entrada/` | `src/backend/hexagono/puertos/entrada/procesar-confirmacion-pago.ts` | Interfaz `ProcesarConfirmacionPago` (`procesar(solicitud)`) y DTOs simples (`SolicitudConfirmacionWebhook`, `ReembolsoRegistradoDto`, `ResultadoConfirmacionPago`). |
| `hexagono/puertos/salida/` | `src/backend/hexagono/puertos/salida/repositorio-pagos.ts` | Extender `RepositorioPagos` con `guardarReembolso`, `obtenerReembolsoPorPago` y `ejecutarConBloqueoCupoConfirmacionTardia` (calcula `cupoDisponible` real evaluando vigencias contra `ahora` del `Reloj`). |
| `hexagono/aplicacion/` | `src/backend/hexagono/aplicacion/servicio-procesar-confirmacion-pago.ts` | Implementa `ProcesarConfirmacionPago` en `ModuloPagosYBoletas`: idempotencia, resolución de estado, confirmación en plazo, recuperación tardía con cupo, o reembolso automático por proveedor original + notificación (`EAC-03`). |
| `adaptadores/salida/persistencia/` | `src/backend/adaptadores/salida/persistencia/repositorio-pagos-pg.ts` | Implementa `guardarReembolso`, `obtenerReembolsoPorPago` sobre la tabla `reembolsos` y transacción `BEGIN` + `SELECT ... FOR UPDATE` sobre `localidades` para calcular cupo disponible real sin `NOW()`. |
| `adaptadores/entrada/http/` | `src/backend/adaptadores/entrada/http/rutas-webhooks-pagos.ts` | Recibe `POST /api/webhooks/pagos/:proveedor`, valida parámetros/firma (en ePayco cuando aplique) e invoca `ProcesarConfirmacionPago.procesar(...)`. |
| `composicion/` | `src/backend/main.ts` | Instancia `ServicioProcesarConfirmacionPago` con sus puertos/adaptadores y lo inyecta en `crearRutasWebhooksPagos(...)`. |
| `src/frontend/` | `src/frontend/src/servicios/pagos.ts`, `src/frontend/src/paginas/comprador/PagoYBoletas.tsx` | Exponer y renderizar el resultado de confirmación tardía (boletas emitidas o aviso detallado de reembolso automático con motivo, proveedor y referencia). |

## 3. Flujo de ejecución y contratos de datos

### Secuencia (`ESC-03` — `cu06-confirmacion-tardia.puml`)
1. `POST /api/webhooks/pagos/:proveedor` recibe payload (`referenciaExterna` / `x_id_invoice` / `x_ref_payco` y `estado` / `x_cod_response`).
2. `ServicioProcesarConfirmacionPago.procesar()` obtiene el `Pago` por `referenciaExterna`.
3. **Idempotencia:**
   - Si `pago.estaAprobado()`, devuelve el estado `APROBADO` con sus boletas existentes.
   - Si `pago.estaReembolsado()`, devuelve el estado `REEMBOLSADO` con su `Reembolso` existente.
   - Si `!pago.estaPendiente()` (`RECHAZADO`), devuelve el estado actual sin cambios.
4. Resuelve el estado real (`estadoReportado` o consultando `registroPasarelas.obtenerPorProveedor(pago.proveedor).consultarEstado(referencia)`).
5. Obtiene `ahora = reloj.ahora()` y carga el `ContextoPagoReserva` (`Reserva`, `Evento`, `Localidad`).
6. Si `estadoFinal === 'PENDIENTE'`, retorna sin mutaciones.
7. Si `estadoFinal === 'RECHAZADO'`: marca `pago.rechazar(ahora)`, persiste el pago y, si la reserva ya venció (`reserva.haVencido(ahora)` y estaba `VIGENTE`), marca `reserva.marcarVencida()` y la guarda.
8. Si `estadoFinal === 'APROBADO'`:
   - **Caso A — Confirmación en plazo (`eventoEstado === 'PUBLICADO' && ahora < eventoFechaHoraInicio && reserva.estaVigente(ahora)`):** aprueba el pago, confirma la reserva, genera y guarda `N` boletas con código aleatorio + QR y notifica (`enviarBoletas`).
   - **Caso B — Confirmación tardía o evento no disponible:**
     - Si `eventoEstado !== 'PUBLICADO'` o `ahora >= eventoFechaHoraInicio`: dispara directamente **Reembolso automático** (`motivo: 'CONFIRMACION_TARDIA'`).
     - Si `eventoEstado === 'PUBLICADO' && ahora < eventoFechaHoraInicio`: ejecuta `repositorioPagos.ejecutarConBloqueoCupoConfirmacionTardia(localidadId, ahora, ...)` bloqueando la localidad con `SELECT ... FOR UPDATE`:
       - Si `cupoDisponible >= reserva.cantidad`: aprueba el pago, confirma la reserva (aunque estuviera `VENCIDA`), emite y guarda boletas QR y notifica (`enviarBoletas`, `confirmacionTardia: true`).
       - Si `cupoDisponible < reserva.cantidad`: libera el bloqueo y ejecuta **Reembolso automático** (`motivo: 'CONFIRMACION_TARDIA'`).
9. **Reembolso automático:** resuelve `registroPasarelas.obtenerPorProveedor(pago.proveedor)` (mismo proveedor original), solicita `solicitarReembolso`, transiciona `pago.aprobar(ahora)` → `pago.marcarReembolsado(ahora)`, marca `reserva.marcarVencida()` si seguía `VIGENTE`, persiste `Pago`, `Reserva` y `Reembolso`, y notifica mediante `servicioMensajeria.notificarReembolsoTardio(...)` (sin abortar el reembolso si falla el envío de correo, `DT-01`).

### Contrato HTTP (`POST /api/webhooks/pagos/:proveedor`)
```json
{
  "pagoId": "uuid",
  "reservaId": "uuid",
  "proveedor": "epayco",
  "referenciaExterna": "EPAYCO-...",
  "valorCop": 30000,
  "estado": "REEMBOLSADO",
  "confirmacionTardia": true,
  "mensaje": "Confirmación tardía sin cupo disponible; reembolso automático tramitado.",
  "boletas": [],
  "reembolso": {
    "reembolsoId": "uuid",
    "proveedor": "epayco",
    "referenciaReembolso": "REF-EPAYCO-...",
    "valorCop": 30000,
    "motivo": "CONFIRMACION_TARDIA",
    "estado": "COMPLETADO",
    "fechaSolicitud": "2026-12-09T23:15:00.000Z"
  }
}
```

## 4. Cobertura de escenarios (`spec.md`)

| Escenario | Componentes que lo cubren |
| :--- | :--- |
| Confirmación tardía aprobada con cupo y antes del inicio confirma compra | `ServicioProcesarConfirmacionPago`, `RepositorioPagosPG` (`FOR UPDATE`), `Reserva.confirmar()`, `GeneradorQR`, `RepositorioBoletasPG`, `ServicioMensajeria` |
| Confirmación tardía sin cupo dispara Reembolso automático y notificación (`EAC-03`) | `ServicioProcesarConfirmacionPago`, `Reembolso`, `RepositorioPagosPG`, `RegistroPasarelasPago`, `ServicioMensajeria.notificarReembolsoTardio` |
| Confirmación tardía desde/después de hora de inicio dispara Reembolso (`EAC-03`) | `ServicioProcesarConfirmacionPago`, puerto `Reloj`, `Reembolso`, `RegistroPasarelasPago`, `ServicioMensajeria` |
| Reembolso usa siempre el proveedor original del Pago aunque cambie `.env` | `Pago.proveedor`, `RegistroPasarelasPago.obtenerPorProveedor(...)`, `fabrica-adaptadores.ts` |
| Confirmación tardía sobre Evento `CANCELADO` dispara Reembolso | `ServicioProcesarConfirmacionPago`, `ContextoPagoReserva.eventoEstado`, `Reembolso`, `ServicioMensajeria` |
| Confirmación aprobada dentro del plazo confirma normalmente | `ServicioProcesarConfirmacionPago`, `Reserva`, `Pago`, `Boleta`, `GeneradorQR`, `ServicioMensajeria` |
| Confirmación rechazada actualiza Pago sin boletas ni reembolso | `ServicioProcesarConfirmacionPago`, `Pago.rechazar()`, `Reserva.marcarVencida()` |
| Confirmación duplicada sobre Pago finalizado es idempotente | `ServicioProcesarConfirmacionPago`, `Pago.estaAprobado()`, `Pago.estaReembolsado()`, `RepositorioPagos.obtenerReembolsoPorPago()` |

## 5. Fuera de alcance (MVP)
- Cancelación masiva de evento publicado por el organizador (`CU-07`).
- Integración de segunda pasarela (`IT-04`) y segundo adaptador de mensajería (`IT-05`).
- Colas/workers de reintento de correo (`DT-01`).
