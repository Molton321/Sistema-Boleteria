# Informe de validación — CU-07: Cancelar evento publicado con reembolsos por el mismo medio y notificación

> **Fecha:** 2026-12-09  
> **Traza:** `CU-07`, `EAC-01`, `EAC-03`, `EAC-05`, `RT-01`, `RT-02`, `RT-03`, `RT-04`, `RN-02`, `DT-01`, `ADR-001`–`ADR-009`  
> **Revisión requerida:** Juan Manuel (Gerente de calidad y proceso)  
> **Entorno verificado:** Backend compilado (`src/backend/dist/main.js`, Node.js + PostgreSQL 16 + `CLOCK_MODE=controllable`), Frontend compilado (`tsc -b && vite build`).

---

## 1. Tabla de validación por escenario (`specs/007-cancelar-evento/spec.md`)

| Escenario | Resultado | Evidencia verificable |
| :--- | :---: | :--- |
| **1. Cancelación exitosa de un evento publicado con reservas vigentes y pagos aprobados** | **Cumple** | `ServicioCancelarEvento.cancelar` (`servicio-cancelar-evento.ts:44-89`) ejecutado contra PostgreSQL real (`RepositorioEventosPG` + `RepositorioPagosPG`): evento pasó a `CANCELADO` con `fechaCancelacion = 2026-12-10T15:00:00.000Z` (del `RelojControlable`), reserva `VIGENTE` pasó a `ANULADA` (`reservasAnuladas: 1`), pagos `APROBADO` pasaron a `REEMBOLSADO` con filas en tabla `reembolsos` (`motivo = 'CANCELACION_EVENTO'`, `estado = 'COMPLETADO'`) y `notificados: 3`. |
| **2. Cancelación exitosa de un evento publicado sin reservas ni pagos** | **Cumple** | `POST /api/organizador/eventos/:id/cancelar` con JWT válido respondió `200 OK` con `{ estado: "CANCELADO", reservasAnuladas: 0, reembolsosProcesados: 0, reembolsosFallidos: 0, notificados: 0, notificacionesFallidas: 0 }`; consulta posterior `GET /api/eventos` confirmó `sigueEnCartelera: false`. |
| **3. Reembolso por el mismo medio de pago original con múltiples proveedores (`EAC-01`, `EAC-03`)** | **Cumple** | Con 1 pago `epayco` (`25000` COP) y 1 pago `wompi` (`50000` COP) en el mismo evento, `ServicioCancelarEvento.procesarReembolsoPago` (`servicio-cancelar-evento.ts:98`) resolvió cada pasarela vía `registroPasarelas.obtenerPorProveedor(pago.proveedor)` (nunca `obtenerActiva()`), enviando reembolso a `epayco` por `25000` COP y a `wompi` por `50000` COP; 100 % de pagos `APROBADO` quedaron en `REEMBOLSADO` con 2 filas en tabla `reembolsos` (`estado = 'COMPLETADO'`). |
| **4. Cancelación con reservas vigentes sin pago aprobado y pagos rechazados** | **Cumple** | En PostgreSQL real, la reserva `VIGENTE` con pago `RECHAZADO` (`30000` COP) pasó a `ANULADA`, el pago permaneció en estado `RECHAZADO` (`RepositorioPagosPG.listarAprobadosPorEvento` filtra `p.estado = 'APROBADO'`), no se insertó fila en `reembolsos` para ese pago y el comprador recibió notificación de anulación de reserva sin cobro. |
| **5. Rechazar cancelación de un evento que no está en estado `PUBLICADO`** | **Cumple** | `POST /api/organizador/eventos/:id/cancelar` sobre evento en `BORRADOR` respondió `409 Conflict` (`{"error":"CONFLICTO","mensaje":"Solo se pueden cancelar eventos en estado PUBLICADO."}`); sobre evento ya `CANCELADO` respondió igualmente `409 Conflict` (`Evento.cancelar` en `evento.ts:106-114`). |
| **6. Rechazar cancelación de un evento inexistente** | **Cumple** | `POST /api/organizador/eventos/<uuid-inexistente>/cancelar` con JWT válido respondió `404 Not Found` (`{"error":"NO_ENCONTRADO","mensaje":"El evento no existe."}`). |
| **7. Rechazar cancelación de un evento sin autenticación válida de Organizador (`EAC-05`)** | **Cumple** | `POST /api/organizador/eventos/:id/cancelar` sin cabecera `Authorization` respondió `401 Unauthorized`, y con token manipulado (`Bearer token.invalido.aqui`) respondió `401 Unauthorized` (`middleware-autenticacion.ts` aplicado en `rutas-organizador-eventos.ts:45`). 100 % de intentos no autenticados rechazados sin alterar datos. |
| **8. Fallo momentáneo del servicio de mensajería no deshace la cancelación ni los reembolsos** | **Cumple** | Ante excepción `SMTP timeout simulado` en `ServicioMensajeria.notificarCancelacionEvento`, `ServicioCancelarEvento.enviarNotificaciones` (`servicio-cancelar-evento.ts:154-174`) registró logs `[cancelar-evento] Fallo al notificar cancelación ... (DT-01)`, reportó `notificacionesFallidas: 2` y conservó en BD el evento en `CANCELADO` y el reembolso completado en `REEMBOLSADO`. |
| **9. Rechazar cancelación de un evento cuya hora de inicio ya pasó según el `Reloj`** | **Cumple** | Con evento publicado iniciando en `+2 h`, se adelantó el reloj vía `POST /api/reloj/adelantar` (`{ "minutos": 180 }` → `2026-12-10T04:16:20.244Z`); `POST /api/organizador/eventos/:id/cancelar` respondió `422 Unprocessable Entity` (`{"error":"REGLA_NEGOCIO","mensaje":"No se puede cancelar un evento que ya inició."}`) y en PostgreSQL `eventos.estado` permaneció `PUBLICADO`. |
| **10. Fallo parcial de una pasarela al reembolsar continúa con los demás reembolsos y registra trazabilidad** | **Cumple** | Con fallo en `epayco` (`completado: false`) y éxito en `wompi` (`completado: true`), el evento quedó en `CANCELADO`, `reembolsosProcesados: 1`, `reembolsosFallidos: 1`; en PostgreSQL el pago `wompi` pasó a `REEMBOLSADO` con fila `reembolsos.estado = 'COMPLETADO'` y el pago `epayco` permaneció `APROBADO` con fila `reembolsos.estado = 'FALLIDO'` (`referencia_reembolso = null`) para trazabilidad. |

---

## 2. Verificación de la regla de dependencia y puerto `Reloj`

### A. `dependency-cruiser` (`npm run arch:check` en `src/backend/`)
```text
> depcruise hexagono adaptadores configuracion main.ts --config .dependency-cruiser.cjs
✔ no dependency violations found (69 modules, 184 dependencies cruised)
```

### B. Auditoría con `grep` sobre `src/backend/hexagono/`
- **Imports prohibidos** (`adaptadores|express|pg|epayco|wompi|resend|nodemailer|jsonwebtoken|bcrypt|qrcode`): **0 coincidencias**.
- **Uso directo del reloj del sistema** (`new Date()` / `Date.now()` en `hexagono/`): **0 coincidencias** (todo instante actual proviene de `reloj.ahora()`).
- **`NOW()` en SQL** (`adaptadores/salida/persistencia/`): **0 usos ejecutables** (solo menciones en comentarios documentando `ADR-008`).

### C. Compilación estática
- Backend (`cd src/backend && npm run build`): **OK (0 errores TypeScript)**.
- Frontend (`cd src/frontend && npm run build`): **OK (`tsc -b && vite build`, 0 errores)**.

---

## 3. Verificación del glosario y Clean Code / SOLID

- **Glosario (`docs/arquitectura.md` sección 10):** Se respetan exactamente `Evento`, `EstadoEvento` (`BORRADOR`, `PUBLICADO`, `CANCELADO`), `Reserva`, `EstadoReserva` (`VIGENTE`, `CONFIRMADA`, `VENCIDA`, `ANULADA`), `Pago`, `EstadoPago` (`APROBADO`, `RECHAZADO`, `REEMBOLSADO`), `Reembolso`, `Reloj`, `PasarelaPago`, `RegistroPasarelasPago` y `ServicioMensajeria` sin introducir sinónimos.
- **SOLID y alcance MVP:**
  - `Reembolso` y `Evento.cancelar` encapsulan invariantes puras en `hexagono/dominio/`.
  - `ServicioCancelarEvento` delega persistencia, pasarelas y mensajería en puertos de salida con funciones privadas pequeñas y alta cohesión.
  - Ningún adaptador de pasarela (`epayco`/`wompi`) ni de mensajería (`resend`/`nodemailer`) requirió modificaciones (`0` cambios).
  - No se introdujeron componentes fuera de `docs/vistas/03-desarrollo.md` ni fuera del alcance MVP.

---

## 4. Hallazgos y acciones

- **Hallazgos críticos:** Ninguno (`10/10` escenarios en `Cumple`, `0` violaciones de arquitectura).
- **Observación menor (informativa):** Para demostración en vivo contra los sandboxes reales de ePayco y Wompi, tener en cuenta la nota de `ADR-006` (si una tarjeta de prueba no admite anulación automática en Sandbox, el sistema registra el `Reembolso` en estado `FALLIDO` y lo informa en el resumen de la interfaz web del Organizador).
