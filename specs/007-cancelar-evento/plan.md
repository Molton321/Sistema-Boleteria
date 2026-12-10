# Plan técnico — CU-07: Cancelar evento publicado con reembolsos por el mismo medio y notificación

> **Traza:** `CU-07`, `EAC-01`, `EAC-03`, `EAC-05`, `RT-01`, `RT-02`, `RT-03`, `RT-04`, `RN-02`, `PA-02`, `PA-03`, `PA-04`, `PA-05`, `DT-01`, `ADR-001`, `ADR-002`, `ADR-003`, `ADR-004`, `ADR-005`, `ADR-006`, `ADR-007`, `ADR-008`, `ADR-009`  
> **Revisión requerida:** Alejandro y Milton (Gerentes de desarrollo)

---

## 1. Decisiones arquitectónicas que aplican

- **`ADR-001` y `ADR-002` (Aceptados):** `CancelarEvento` vive dentro de `ModuloEventos` en `src/backend/hexagono/` sin importar adaptadores ni librerías externas (`0` violaciones en `dependency-cruiser`) y sin dependencias cíclicas con otros módulos.
- **`ADR-005` (Aceptado):** El retiro del evento a `CANCELADO` y la anulación de sus reservas `VIGENTE` se ejecutan en una transacción ACID en PostgreSQL (`AdaptadorPostgreSQL`) para impedir nuevas reservas o pagos concurrentes. Los reembolsos se persisten en la tabla `reembolsos` ya existente en `001_esquema_inicial.sql`.
- **`ADR-006` (Aceptado):** Cada `Pago` en estado `APROBADO` se reembolsa consultando `RegistroPasarelasPago.obtenerPorProveedor(pago.proveedor)` para usar **siempre el mismo medio de pago original** (`epayco` o `wompi`), independientemente de `PAYMENT_GATEWAY` en `.env`. Ante fallos o límites de Sandbox en un pago, se registra el `Reembolso` con estado `FALLIDO` y se continúa con los demás reembolsos.
- **`ADR-007` (Aceptado) y `DT-01`:** Las notificaciones de cancelación y reembolso se envían a través del puerto `ServicioMensajeria.notificarCancelacionEvento(...)` (Resend o Nodemailer según `MESSAGING_PROVIDER`). Si el servicio de mensajería falla momentáneamente, el fallo se registra en log sin revertir la cancelación ni los reembolsos.
- **`ADR-008` (Aceptado):** La validación de que la hora de inicio del evento no haya pasado y las fechas de cancelación/solicitud de reembolso se obtienen exclusivamente mediante `reloj.ahora()`.
- **`ADR-009` (Aceptado):** El endpoint administrativo está protegido por `middleware-autenticacion.ts` (JWT de Organizador, `EAC-05`).

---

## 2. Componentes por capa (según `docs/vistas/03-desarrollo.md`)

| Capa | Archivo | Cambio | Responsabilidad |
| :--- | :--- | :--- | :--- |
| `hexagono/dominio/` | `src/backend/hexagono/dominio/evento.ts` | Modificar | Agregar `cancelar(ahora: Date)`: exige `estado === 'PUBLICADO'` (`ErrorConflictoDominio`) y `fechaHoraInicio > ahora` (`ErrorReglaNegocio`), cambiando `_estado` a `'CANCELADO'`. |
| `hexagono/dominio/` | `src/backend/hexagono/dominio/reembolso.ts` | Crear | Entidad de dominio `Reembolso` (`id`, `pagoId`, `proveedor`, `referenciaReembolso`, `valorCop`, `motivo`, `estado: 'SOLICITADO' \| 'COMPLETADO' \| 'FALLIDO'`, `fechaSolicitud`) con validaciones puras. |
| `hexagono/dominio/` | `src/backend/hexagono/dominio/pago.ts` | Reutilizar | Reutiliza `Pago.marcarReembolsado(ahora)` ya existente. |
| `hexagono/puertos/entrada/` | `src/backend/hexagono/puertos/entrada/cancelar-evento.ts` | Crear | Interfaz `CancelarEvento` y DTOs `SolicitudCancelarEvento` y `ResultadoCancelacionEvento`. |
| `hexagono/puertos/salida/` | `src/backend/hexagono/puertos/salida/repositorio-eventos.ts` | Modificar | Agregar `cancelarEventoYAnularReservasVigentes(eventoId: string, ahora: Date): Promise<ReservaAnuladaResumen[]>` para ejecutar el paso 1 en transacción ACID. |
| `hexagono/puertos/salida/` | `src/backend/hexagono/puertos/salida/repositorio-pagos.ts` | Modificar | Agregar `listarAprobadosPorEvento(eventoId: string): Promise<PagoAprobadoDeEvento[]>` y `registrarReembolsoYActualizarPago(reembolso: Reembolso, pagoActualizado?: Pago): Promise<void>`. |
| `hexagono/puertos/salida/` | `pasarela-pago.ts`, `servicio-mensajeria.ts`, `reloj.ts` | Reutilizar | Reutiliza `RegistroPasarelasPago.obtenerPorProveedor`, `PasarelaPago.solicitarReembolso`, `ServicioMensajeria.notificarCancelacionEvento` y `Reloj.ahora` sin cambios. |
| `hexagono/aplicacion/` | `src/backend/hexagono/aplicacion/servicio-cancelar-evento.ts` | Crear | Implementa `CancelarEvento` (`ModuloEventos`): valida organizador/evento/reloj, ejecuta cancelación + anulación, procesa reembolsos por proveedor original y notifica compradores. |
| `adaptadores/entrada/http/` | `src/backend/adaptadores/entrada/http/rutas-organizador-eventos.ts` | Modificar | Expone `POST /api/organizador/eventos/:id/cancelar` protegido por `requiereOrganizador` (JWT) y traduce errores vía `middlewareErrores`. |
| `adaptadores/salida/persistencia/` | `src/backend/adaptadores/salida/persistencia/repositorio-eventos-pg.ts` | Modificar | Implementa `cancelarEventoYAnularReservasVigentes` con transacción `BEGIN` / `UPDATE eventos` / `UPDATE reservas ... RETURNING` / `COMMIT`. |
| `adaptadores/salida/persistencia/` | `src/backend/adaptadores/salida/persistencia/repositorio-pagos-pg.ts` | Modificar | Implementa `listarAprobadosPorEvento` y `registrarReembolsoYActualizarPago` (`INSERT INTO reembolsos` + `UPDATE pagos` en transacción ACID). |
| `adaptadores/salida/` | `adaptador-epayco-sandbox.ts`, `adaptador-wompi-sandbox.ts`, `adaptador-resend.ts`, `adaptador-nodemailer.ts` | Reutilizar | Reutilizan sus métodos ya implementados `solicitarReembolso` y `notificarCancelacionEvento` sin modificaciones. |
| `composicion/` | `src/backend/main.ts` | Modificar | Instancia `ServicioCancelarEvento` con sus dependencias y lo inyecta en `crearRutasOrganizadorEventos`. |
| `src/frontend/` | `src/frontend/src/paginas/organizador/GestionEventos.tsx` | Modificar | Agrega botón **"Cancelar evento"** para eventos en estado `PUBLICADO` (con confirmación), llama al endpoint y muestra el resumen de cancelación y reembolsos. |

---

## 3. Flujo de ejecución y contratos de datos

### Secuencia paso a paso (alineada con `docs/diagramas/secuencias/cu07-cancelar-evento.puml`)
1. `AdaptadorHttp` recibe `POST /api/organizador/eventos/:id/cancelar` con cabecera `Authorization: Bearer <JWT>`.
2. `middleware-autenticacion.ts` valida el JWT; si falta o es inválido responde **`401 Unauthorized`** sin ejecutar lógica de negocio (`EAC-05`).
3. `ServicioCancelarEvento.cancelar({ eventoId, organizadorId })`:
   - Consulta el evento con `repositorioEventos.buscarPorId(eventoId)`. Si no existe o no pertenece al `organizadorId`, lanza `ErrorNoEncontrado` (**`404 Not Found`**).
   - Obtiene `ahora = reloj.ahora()` e invoca `evento.cancelar(ahora)`:
     - Si `estado !== 'PUBLICADO'` → `ErrorConflictoDominio` (**`409 Conflict`**).
     - Si `fechaHoraInicio <= ahora` → `ErrorReglaNegocio` (**`422 Unprocessable Entity`**).
   - **Paso 1 (ACID):** invoca `repositorioEventos.cancelarEventoYAnularReservasVigentes(evento.id, ahora)` que en una transacción actualiza `eventos.estado = 'CANCELADO'` y pasa todas las reservas del evento en estado `VIGENTE` a `ANULADA`, devolviendo la lista de reservas anuladas (documento y correo del comprador).
   - **Paso 2 (Reembolsos por el mismo medio original):** consulta `repositorioPagos.listarAprobadosPorEvento(evento.id)`. Por cada pago `APROBADO`:
     - Obtiene la pasarela original con `registroPasarelas.obtenerPorProveedor(pago.proveedor)`.
     - Llama a `pasarela.solicitarReembolso({ referenciaExterna: pago.referenciaExterna, valorCop: pago.valorCop, motivo: 'CANCELACION_EVENTO' })` dentro de `try/catch`.
     - Si `respuesta.completado === true`: invoca `pago.marcarReembolsado(ahora)`, crea `Reembolso` con estado `'COMPLETADO'` y referencia devuelta, y persiste ambos en `repositorioPagos.registrarReembolsoYActualizarPago(reembolso, pago)`.
     - Si `respuesta.completado === false` o la pasarela lanza excepción: registra log de trazabilidad, crea `Reembolso` con estado `'FALLIDO'` (sin cambiar el `Pago`, que permanece `APROBADO`), persiste el `Reembolso` y continúa con el siguiente pago.
   - **Paso 3 (Notificaciones desacopladas):** por cada comprador con pago reembolsado/fallido y cada comprador con reserva anulada (evitando duplicar avisos redundantes para el mismo pago/reserva), invoca `servicioMensajeria.notificarCancelacionEvento(...)` dentro de `try/catch`. Si el envío falla, registra el error en log (`DT-01`) e incrementa `notificacionesFallidas` sin revertir la cancelación ni los reembolsos.
   - Retorna `ResultadoCancelacionEvento`.

### Contrato HTTP
- **Petición:**
  - `POST /api/organizador/eventos/:id/cancelar`
  - Header obligatorio: `Authorization: Bearer <JWT>`
- **Respuesta `200 OK` (JSON):**
```json
{
  "eventoId": "uuid",
  "estado": "CANCELADO",
  "fechaCancelacion": "2026-12-10T15:00:00.000Z",
  "reservasAnuladas": 1,
  "reembolsosProcesados": 2,
  "reembolsosFallidos": 0,
  "notificados": 3,
  "notificacionesFallidas": 0
}
```
- **Errores traducidos por `middlewareErrores` (`PA-03`):** `401` (JWT inválido/ausente), `404` (evento inexistente), `409` (evento no está `PUBLICADO`), `422` (evento ya inició).

---

## 4. Cobertura de escenarios (`spec.md`)

| Escenario en `spec.md` | Componentes que lo satisfacen |
| :--- | :--- |
| Cancelación exitosa de evento publicado con reservas vigentes y pagos aprobados | `Evento.cancelar`, `Reembolso`, `Pago.marcarReembolsado`, `ServicioCancelarEvento`, `RepositorioEventosPG`, `RepositorioPagosPG`, `RegistroPasarelasPago`, `ServicioMensajeria`, `rutas-organizador-eventos.ts`, `GestionEventos.tsx` |
| Cancelación exitosa de evento publicado sin reservas ni pagos | `Evento.cancelar`, `ServicioCancelarEvento`, `RepositorioEventosPG` |
| Reembolso por el mismo medio original con múltiples proveedores (`EAC-01`, `EAC-03`) | `ServicioCancelarEvento`, `RegistroPasarelasPago.obtenerPorProveedor`, `AdaptadorEpaycoSandbox`, `AdaptadorWompiSandbox`, `Reembolso`, `RepositorioPagosPG` |
| Cancelación con reservas vigentes sin pago aprobado y pagos rechazados | `RepositorioEventosPG.cancelarEventoYAnularReservasVigentes`, `RepositorioPagosPG.listarAprobadosPorEvento` (filtra solo `APROBADO`), `ServicioCancelarEvento`, `ServicioMensajeria` |
| Rechazar cancelación de evento en `BORRADOR` o `CANCELADO` | `Evento.cancelar` (`ErrorConflictoDominio`), `middlewareErrores` (`409`) |
| Rechazar cancelación de evento inexistente | `ServicioCancelarEvento` (`ErrorNoEncontrado`), `middlewareErrores` (`404`) |
| Rechazar cancelación sin autenticación válida de Organizador (`EAC-05`) | `middleware-autenticacion.ts` (`401`), `rutas-organizador-eventos.ts` |
| Fallo momentáneo del servicio de mensajería no deshace cancelación ni reembolsos | `ServicioCancelarEvento` (`try/catch` en notificación + log `DT-01`) |
| Rechazar cancelación de evento cuya hora de inicio ya pasó según `Reloj` | `Evento.cancelar(ahora)` (`ErrorReglaNegocio`), puerto `Reloj`, `middlewareErrores` (`422`) |
| Fallo parcial de una pasarela al reembolsar continúa con los demás y registra trazabilidad | `ServicioCancelarEvento` (`try/catch` por pago), `Reembolso` (`estado = 'FALLIDO'`), `RepositorioPagosPG.registrarReembolsoYActualizarPago` |

---

## 5. Fuera de alcance (MVP)

- Reintento automático en segundo plano (worker/cola) para reembolsos fallidos o notificaciones fallidas (`DT-01`, `RN-04`).
- Devoluciones parciales a solicitud del comprador o cancelación selectiva por localidad (`vision.md` sección 3).
- Modificación de `AdaptadorEpaycoSandbox`, `AdaptadorWompiSandbox`, `AdaptadorResend` o `AdaptadorNodemailer` (sus contratos ya soportan `solicitarReembolso` y `notificarCancelacionEvento`).
