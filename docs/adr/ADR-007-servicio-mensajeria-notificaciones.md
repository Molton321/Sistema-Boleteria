# ADR-007: Aislar el servicio de mensajería detrás del puerto ServicioMensajeria con Resend en Iteración 1 y segundo adaptador configurable en Iteración 2

## Estado
**Aceptado** — 2026-12-01

## Contexto
El sistema debe notificar al comprador en tres situaciones críticas: (1) entrega de boletas emitidas con código único e **imagen de código QR** tras aprobar el pago (`CU-05`), (2) aviso de **reembolso automático** por confirmación tardía sin cupo o fuera de horario (`CU-06`, [EAC-03](../drivers.md#eac-03-fiabilidad-tolerancia-a-fallos-en-confirmación-tardía-y-cancelaciones)) y (3) aviso de **cancelación de evento** y reembolso (`CU-07`). Al igual que con pagos, la guía exige poder cambiar el proveedor de mensajería por configuración (`.env`) sin modificar el núcleo ([RT-02](../drivers.md#3-restricciones), [EAC-01](../drivers.md#eac-01-mantenibilidad-modularidad-y-modificabilidad)). El equipo eligió **Resend** como adaptador real inicial ([RT-06](../drivers.md#3-restricciones)).

## Alternativas consideradas

### Opción A: Puerto `ServicioMensajeria` en el núcleo + `AdaptadorResend` (Iter. 1) y segundo adaptador configurable (Iter. 2)
- **Descripción:** El núcleo define la interfaz `ServicioMensajeria` con métodos expresados en lenguaje del dominio (`enviarBoletas`, `notificarReembolsoTardio`, `notificarCancelacionEvento`), recibiendo DTOs con datos del comprador, evento y boletas (incluyendo código y representación de imagen QR producida por el puerto `GeneradorQR`). En Iteración 1 se implementa `AdaptadorResend`; en Iteración 2 se agrega un segundo adaptador (SMTP/Nodemailer o Consola/Archivo HTML con QR visible) seleccionable mediante `MESSAGING_PROVIDER` en `.env`.
- **Ventajas:**
  - Cumple `RT-02` y `EAC-01`: el núcleo desconoce si la notificación viaja por API de Resend, SMTP o archivo local; el PR de Iteración 2 demuestra **0 cambios en `hexagono/`**.
  - Entrega correos reales con boletas y QR visibles al comprador usando el plan gratuito de Resend (`RN-04`, `RT-06`).
  - Desacopla la generación del QR (`GeneradorQR`) del canal de envío (`ServicioMensajeria`), respetando SRP.
- **Desventajas:**
  - El plan gratuito de Resend sin dominio propio restringe los destinatarios al correo del titular de la cuenta (`R-03`).
  - La llamada a un API externo de correo agrega latencia si falla o hay lentitud de red.

### Opción B: Uso directo del SDK de Resend desde los casos de uso
- **Ventajas:**
  - Menos archivos iniciales.
- **Desventajas:**
  - Viola `RT-01`, `RT-02` y `EAC-01`: acopla el núcleo a Resend y obliga a modificar casos de uso al cambiar de proveedor.

### Opción C: Solo mensajería simulada en consola/log sin correo real
- **Ventajas:**
  - Sin restricciones de cuentas externas ni límites de destinatarios.
- **Desventajas:**
  - Descartada como único adaptador por decisión del equipo (`RT-06`), que desea enviar notificaciones reales vía Resend; sí es excelente candidata como **segundo adaptador** intercambiable en Iteración 2.

## Decisión
Se elige la **Opción A**: puerto `ServicioMensajeria` en `hexagono/puertos/salida/`, implementado en Iteración 1 con **`AdaptadorResend`** y extendido en Iteración 2 (`IT-05`) con un **segundo adaptador intercambiable por `.env`** (`MESSAGING_PROVIDER=resend|<segundo_proveedor>`), sin modificar el núcleo. La generación de la imagen QR vive en el puerto separado `GeneradorQR`.

Responde a [RT-02](../drivers.md#3-restricciones), [RT-06](../drivers.md#3-restricciones), [EAC-01](../drivers.md#eac-01-mantenibilidad-modularidad-y-modificabilidad), [EAC-03](../drivers.md#eac-03-fiabilidad-tolerancia-a-fallos-en-confirmación-tardía-y-cancelaciones) y [PA-05](../drivers.md#4-preocupaciones-arquitectónicas).

## Consecuencias

### Positivas
- Correo electrónico real con boletas e imagen QR en la demostración con Resend.
- Intercambio limpio a un segundo canal de mensajería en Iteración 2 sin tocar `hexagono/`.
- Separación clara entre generación del QR y transporte de la notificación (SRP).

### Negativas y costos aceptados
- **Restricción de destinatarios en free-tier de Resend:** si no se verifica un dominio propio, el envío real funcionará únicamente hacia correos autorizados en la cuenta de prueba.
- **Gestión de errores de envío:** un fallo de red del proveedor de correo no debe deshacer una compra ya pagada y confirmada; el adaptador debe registrar el error de entrega en logs para trazabilidad sin corromper las boletas ya emitidas.

### Riesgos y mitigación
- **Riesgo:** Bloqueo de envío a correos arbitrarios durante la demostración con Resend (`R-03`).
- **Mitigación:** Configurar en el script de datos de demostración correos válidos/autorizados para la prueba con Resend y habilitar el cambio inmediato al segundo adaptador en `.env` para demostrar el intercambio.

### Vistas afectadas
- [Vista de desarrollo (03-desarrollo.md)](../vistas/03-desarrollo.md)
- Vista de procesos (`02-procesos.md`) y secuencias `cu05`, `cu06`, `cu07` (Iteración 1)
