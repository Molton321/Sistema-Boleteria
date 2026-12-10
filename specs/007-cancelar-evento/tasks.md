# Tareas — CU-07: Cancelar evento publicado con reembolsos por el mismo medio y notificación

> **Orden:** de adentro hacia afuera. 1 sesión = 1 tarea = 1 commit con ID `T-XX`. Total estimado: `4.5 h` (agrupable en 2 sub-issues `<= 4 h` en GitHub Projects: núcleo `T-01`–`T-03` = `2.0 h` y adaptadores/UI/validación `T-04`–`T-08` = `2.5 h`).

- [x] **T-01:** Agregar `Evento.cancelar(ahora)` y crear entidad `Reembolso` en el dominio (`0.5 h`)
  - **Archivos:** `src/backend/hexagono/dominio/evento.ts`, `src/backend/hexagono/dominio/reembolso.ts`
  - **Escenarios:** Cancelación exitosa de evento publicado, rechazo por estado `BORRADOR`/`CANCELADO`, rechazo por hora de inicio pasada (`Reloj`), registro de `Reembolso` exitoso y fallido
  - **Depende de:** `CU-02`, `CU-05`

- [ ] **T-02:** Definir puerto de entrada `CancelarEvento` y extender puertos de salida `RepositorioEventos` y `RepositorioPagos` (`0.5 h`)
  - **Archivos:** `src/backend/hexagono/puertos/entrada/cancelar-evento.ts`, `src/backend/hexagono/puertos/salida/repositorio-eventos.ts`, `src/backend/hexagono/puertos/salida/repositorio-pagos.ts`
  - **Escenarios:** Todos los escenarios de `CU-07`, incluyendo `EAC-01` y `EAC-03`
  - **Depende de:** `T-01`

- [ ] **T-03:** Implementar caso de uso `ServicioCancelarEvento` en `ModuloEventos` (`1.0 h`)
  - **Archivos:** `src/backend/hexagono/aplicacion/servicio-cancelar-evento.ts`
  - **Escenarios:** Cancelación exitosa con reservas y pagos, evento sin reservas ni pagos, reembolso por mismo medio con múltiples proveedores (`EAC-01`, `EAC-03`), reservas vigentes con pagos rechazados, evento inexistente, estado inválido, hora pasada, fallo parcial de pasarela y fallo momentáneo de mensajería (`DT-01`)
  - **Depende de:** `T-02`

- [ ] **T-04:** Implementar `cancelarEventoYAnularReservasVigentes` (transacción ACID) en `RepositorioEventosPG` (`0.5 h`)
  - **Archivos:** `src/backend/adaptadores/salida/persistencia/repositorio-eventos-pg.ts`
  - **Escenarios:** Cancelación exitosa, evento sin reservas, anulación atómica de reservas `VIGENTE` a `ANULADA`
  - **Depende de:** `T-02`

- [ ] **T-05:** Implementar `listarAprobadosPorEvento` y `registrarReembolsoYActualizarPago` en `RepositorioPagosPG` (`0.5 h`)
  - **Archivos:** `src/backend/adaptadores/salida/persistencia/repositorio-pagos-pg.ts`
  - **Escenarios:** Reembolso por mismo medio original (`EAC-01`, `EAC-03`), exclusión de pagos `RECHAZADO`, persistencia de `Reembolso` `COMPLETADO` y `FALLIDO`
  - **Depende de:** `T-02`

- [ ] **T-06:** Exponer `POST /api/organizador/eventos/:id/cancelar` protegido con JWT en `rutas-organizador-eventos.ts` y cablear `ServicioCancelarEvento` en `main.ts` (`0.5 h`)
  - **Archivos:** `src/backend/adaptadores/entrada/http/rutas-organizador-eventos.ts`, `src/backend/main.ts`
  - **Escenarios:** Todos los escenarios HTTP de `CU-07` y rechazo `401` sin JWT válido (`EAC-05`)
  - **Depende de:** `T-03`, `T-04`, `T-05`

- [ ] **T-07:** Agregar acción "Cancelar evento" con confirmación y resumen en `GestionEventos.tsx` (`0.5 h`)
  - **Archivos:** `src/frontend/src/paginas/organizador/GestionEventos.tsx`
  - **Escenarios:** Flujo web completo del Organizador para cancelar un evento publicado y ver el resumen de reservas anuladas, reembolsos y notificaciones
  - **Depende de:** `T-06`

- [ ] **T-08:** Validar escenario por escenario (API, BD, múltiples pasarelas, JWT y regla de dependencia) y generar `validacion.md` (`0.5 h`)
  - **Archivos:** `specs/007-cancelar-evento/validacion.md`
  - **Escenarios:** Todos los 10 escenarios de `spec.md` + `EAC-01`, `EAC-03`, `EAC-05` + `npm run arch:check` con 0 violaciones
  - **Depende de:** `T-07`
