# Tareas — CU-06: Procesar confirmación tardía de pago

> **Orden:** de adentro hacia afuera. 1 sesión = 1 tarea = 1 commit con ID `T-XX (CU-06)`. Total estimado: `3.5 h` (`SUB-14`, `<= 4.0 h` en GitHub Projects).

- [x] **T-01:** Crear entidad `Reembolso` (`MotivoReembolso`, `EstadoReembolso`) y agregar `estaReembolsado()` en `Pago` (`0.5 h`)
  - **Archivos:** `src/backend/hexagono/dominio/reembolso.ts`, `src/backend/hexagono/dominio/pago.ts`
  - **Escenarios:** Registro de reembolso automático (`CONFIRMACION_TARDIA`), idempotencia en estado `REEMBOLSADO`
  - **Depende de:** `CU-05` (`T-01`)

- [x] **T-02:** Definir puerto de entrada `ProcesarConfirmacionPago` y extender puerto de salida `RepositorioPagos` con persistencia de reembolsos y bloqueo de cupo para confirmación tardía (`0.5 h`)
  - **Archivos:** `src/backend/hexagono/puertos/entrada/procesar-confirmacion-pago.ts`, `src/backend/hexagono/puertos/salida/repositorio-pagos.ts`
  - **Escenarios:** Todos los escenarios de `CU-06`
  - **Depende de:** `T-01`

- [x] **T-03:** Implementar caso de uso `ServicioProcesarConfirmacionPago` (idempotencia, confirmación en plazo, recuperación tardía con cupo, reembolso automático por proveedor original y notificación con protección `DT-01`) (`1.0 h`)
  - **Archivos:** `src/backend/hexagono/aplicacion/servicio-procesar-confirmacion-pago.ts`
  - **Escenarios:** Todos los escenarios de negocio de `CU-06` y `EAC-03`
  - **Depende de:** `T-02`

- [x] **T-04:** Implementar `guardarReembolso`, `obtenerReembolsoPorPago` y bloqueo pesimista `SELECT ... FOR UPDATE` en `RepositorioPagosPG` sin `NOW()` (`0.5 h`)
  - **Archivos:** `src/backend/adaptadores/salida/persistencia/repositorio-pagos-pg.ts`
  - **Escenarios:** Recuperación tardía con cupo atómico, persistencia en tabla `reembolsos` e idempotencia
  - **Depende de:** `T-02`

- [x] **T-05:** Conectar `rutas-webhooks-pagos.ts` al puerto `ProcesarConfirmacionPago` (validación de payload/firma) y cablear `ServicioProcesarConfirmacionPago` en `main.ts` (`0.4 h`)
  - **Archivos:** `src/backend/adaptadores/entrada/http/rutas-webhooks-pagos.ts`, `src/backend/main.ts`
  - **Escenarios:** Todos los escenarios de `CU-06` vía HTTP webhook
  - **Depende de:** `T-03`, `T-04`

- [x] **T-06:** Actualizar `PagoYBoletas.tsx` y `src/frontend/src/servicios/pagos.ts` para visualizar confirmación tardía aprobada y aviso detallado de `REEMBOLSADO` (`0.3 h`)
  - **Archivos:** `src/frontend/src/servicios/pagos.ts`, `src/frontend/src/paginas/comprador/PagoYBoletas.tsx`
  - **Escenarios:** Visualización web de confirmación tardía y reembolso automático
  - **Depende de:** `T-05`

- [x] **T-07:** Validar escenario por escenario (PostgreSQL 16, `RelojControlable`, `EAC-03`, `dependency-cruiser` y `grep`) y generar `validacion.md` (`0.3 h`)
  - **Archivos:** `specs/006-confirmacion-tardia/validacion.md`
  - **Escenarios:** Todos los escenarios de `CU-06` + `0` violaciones en `src/backend/hexagono/`
  - **Depende de:** `T-06`
