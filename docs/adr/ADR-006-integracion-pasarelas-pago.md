# ADR-006: Aislar pasarelas de pago detrás del puerto PasarelaPago con ePayco Sandbox en Iteración 1 y segunda pasarela configurable en Iteración 2

## Estado
**Reemplazado por [ADR-010](ADR-010-reemplazo-pasarela-principal-stripe.md) y [ADR-011](ADR-011-segunda-pasarela-simulada-respaldo.md)** — 2026-12-09 *(Aceptado originalmente el 2026-12-01; el diseño de los puertos `PasarelaPago` y `RegistroPasarelasPago` permanece vigente sin cambios en `hexagono/`, reemplazándose los proveedores ePayco Sandbox y Wompi/MercadoPago por Stripe Test Mode y Pasarela Simulada)*

## Contexto
El objetivo principal del sistema exige **cambiar o integrar una nueva pasarela de pago agregando adaptadores y editando solo `.env`, sin modificar ningún archivo del dominio ni de los casos de uso en Git** ([RT-02](../drivers.md#3-restricciones), [EAC-01](../drivers.md#eac-01-mantenibilidad-modularidad-y-modificabilidad)). Además, las reglas de negocio ([RN-02](../drivers.md#3-restricciones)) requieren soportar pagos en estado `APROBADO`, `RECHAZADO` y `PENDIENTE` (bloqueando reintentos mientras un pago esté pendiente), manejar **confirmaciones tardías** con reembolso automático si venció sin cupo o pasó la hora de inicio ([EAC-03](../drivers.md#eac-03-fiabilidad-tolerancia-a-fallos-en-confirmación-tardía-y-cancelaciones)) y reembolsar **por el mismo medio de pago** al cancelar un evento (`CU-07`). El equipo definió conectar **ePayco Sandbox** en Iteración 1 y agregar una segunda pasarela real en Sandbox en Iteración 2 ([RT-06](../drivers.md#3-restricciones)).

## Alternativas consideradas

### Opción A: Puerto `PasarelaPago` + `RegistroPasarelasPago` dirigido por `.env` (ePayco Sandbox en Iter. 1; segunda pasarela Sandbox en PR dedicado de Iter. 2)
- **Descripción:** El núcleo define los puertos `PasarelaPago` (operaciones de negocio: iniciar cobro, consultar estado, procesar confirmación y solicitar reembolso) y `RegistroPasarelasPago` (resuelve la pasarela activa configurada en `PAYMENT_GATEWAY` para nuevos pagos, y resuelve la pasarela histórica por nombre de proveedor para reembolsos). Cada entidad `Pago` persiste el `proveedor` que lo procesó. En Iteración 1 se implementa `AdaptadorEpaycoSandbox`; en Iteración 2 se agrega `AdaptadorSegundaPasarela` (Wompi o MercadoPago Sandbox) en un PR separado.
- **Ventajas:**
  - Cumple estrictamente `RT-02` y `EAC-01`: el PR de Iteración 2 demuestra en `git show --stat` **0 cambios en `hexagono/`**.
  - Garantiza la regla de reembolso **por el mismo medio de pago** (`CU-07`, `CU-06`) incluso cuando un evento tiene compras hechas antes y después de cambiar `PAYMENT_GATEWAY` en `.env`.
  - Traduce las respuestas heterogéneas de cada pasarela a los tres estados del dominio (`APROBADO`, `RECHAZADO`, `PENDIENTE`) dentro del adaptador.
- **Desventajas:**
  - Depende de conectividad a internet y disponibilidad del entorno Sandbox de ePayco y la segunda pasarela durante la demostración.
  - Los webhooks asíncronos de ePayco (`url_confirmation`) requieren una URL HTTPS accesible públicamente (túnel en local) o validación activa por `ref_payco`.

### Opción B: Integración directa al SDK de ePayco dentro del caso de uso `PagarReserva`
- **Ventajas:**
  - Menor número de clases iniciales.
- **Desventajas:**
  - Viola directamente `RT-01`, `RT-02` y `EAC-01`: obliga a reescribir el núcleo para integrar una segunda pasarela y rompe la regla de dependencia.

### Opción C: Solo pasarelas simuladas en memoria/archivo sin conectar Sandbox real
- **Ventajas:**
  - Control total offline y cero dependencia de red o webhooks externos.
- **Desventajas:**
  - Descartada por el equipo (`RT-06`, [alineacion-inicial.md](../equipo/alineacion-inicial.md)), que busca dejar una integración real operativa contra ePayco Sandbox y una segunda pasarela real.

## Decisión
Se elige la **Opción A**: definir `PasarelaPago` y `RegistroPasarelasPago` en `hexagono/puertos/salida/`, registrar el `proveedor` en cada `Pago`, implementar **ePayco Sandbox** en Iteración 1 y agregar la **segunda pasarela Sandbox** (Wompi o MercadoPago) en Iteración 2 vía configuración `.env` (`PAYMENT_GATEWAY`) sin tocar el núcleo.

Para los webhooks de ePayco en entorno local, el adaptador HTTP expondrá un endpoint de confirmación (`/api/webhooks/pagos/:proveedor`) operable tanto mediante túnel HTTPS (ej. `cloudflared`/`ngrok`) como mediante consulta de validación de referencia (`ref_payco`), verificando firma/integridad antes de invocar el puerto de entrada `ProcesarConfirmacionPago`.

Responde a [RT-02](../drivers.md#3-restricciones), [RT-06](../drivers.md#3-restricciones), [EAC-01](../drivers.md#eac-01-mantenibilidad-modularidad-y-modificabilidad), [EAC-03](../drivers.md#eac-03-fiabilidad-tolerancia-a-fallos-en-confirmación-tardía-y-cancelaciones), [PA-05](../drivers.md#4-preocupaciones-arquitectónicas), `CU-05`, `CU-06` y `CU-07`.

## Consecuencias

### Positivas
- Evidencia irrefutable en el historial de Git de Iteración 2 de intercambio de pasarela con **0 cambios en el núcleo**.
- Reembolsos trazables y consistentes por el mismo medio de pago original (`RNeg-09`).
- Aislamiento completo de formatos JSON, firmas y códigos de estado propietarios de cada pasarela.

### Negativas y costos aceptados
- **Dependencia de red y cuentas Sandbox:** el equipo debe gestionar credenciales sandbox en `.env` (nunca versionadas en Git) y contar con túnel HTTPS para webhooks en vivo.
- **Restricciones de reembolso en Sandbox:** si un proveedor sandbox limita anulaciones automáticas en ciertas tarjetas de prueba, el adaptador debe registrar con transparencia el resultado del intento de reembolso y exponer trazabilidad clara para la sustentación.

### Riesgos y mitigación
- **Riesgo:** Falla temporal del sandbox externo o demora de webhook durante la sustentación (`R-02`).
- **Mitigación:** Soportar consulta activa del estado por `ref_payco` además del webhook, probar anticipadamente los escenarios de aprobación/rechazo/pendiente de ePayco y documentar las credenciales de prueba en la guía de demostración.

### Vistas afectadas
- [Vista lógica (01-logica.md)](../vistas/01-logica.md) (atributo `proveedor` en `Pago` y entidad `Reembolso`)
- [Vista de desarrollo (03-desarrollo.md)](../vistas/03-desarrollo.md)
- Vista de procesos (`02-procesos.md`) y secuencias `cu05`, `cu06`, `cu07` (Iteración 1)
