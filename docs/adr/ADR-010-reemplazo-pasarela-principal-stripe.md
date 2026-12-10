# ADR-010: Adoptar Stripe (Test Mode) como pasarela de pago principal en reemplazo de ePayco Sandbox

## Estado
**Aceptado** — 2026-12-09 *(Reemplaza parcialmente a [ADR-006](ADR-006-integracion-pasarelas-pago.md) en la selección de la pasarela principal; mantiene intactos los puertos `PasarelaPago` y `RegistroPasarelasPago` en `hexagono/`)*

## Contexto
En [ADR-006](ADR-006-integracion-pasarelas-pago.md) se definió integrar **ePayco Sandbox** como pasarela principal (Iteración 1) y una segunda pasarela Sandbox externa (**Wompi Sandbox** en Iteración 2) detrás de los puertos `PasarelaPago` y `RegistroPasarelasPago`. Aunque la integración técnica en el núcleo y los adaptadores cumplía la arquitectura hexagonal, en una reunión extraordinaria del equipo convocada el **09/12/2026** por el Líder de equipo (**Alejandro**, `@AlejoPress4`) junto con **Juan Manuel** (`@Aguirre1124`) y **Milton** (`@Molton321`), se identificó un bloqueador externo de carácter **administrativo y de negocio** no previsto inicialmente:

- Las pasarelas locales (ePayco y Wompi) exigen **datos formales de negocio** para habilitar y operar cuentas/entornos Sandbox funcionales (información legal de comercio constituido, RUT/NIT empresarial, documentación mercantil, cuenta bancaria comercial y verificaciones KYC/KYB).
- Al tratarse de un proyecto académico universitario con presupuesto cero ([RN-04](../drivers.md#3-restricciones)), el equipo no cuenta con dichos datos comerciales ni puede registrar una empresa real para operar las cuentas.
- Se requiere una pasarela real en modo de prueba que permita configuración inmediata sin fricción legal/comercial, soporte moneda COP, ofrezca tarjetas de prueba deterministas para los tres estados exigidos por [RN-02](../drivers.md#3-restricciones) (`APROBADO`, `RECHAZADO`, `PENDIENTE`), soporte webhooks verificables y reembolsos por API (`CU-06`, `CU-07`), y se integre con **0 archivos modificados en `src/backend/hexagono/`** ([RT-02](../drivers.md#3-restricciones), [EAC-01](../drivers.md#eac-01-mantenibilidad-modularidad-y-modificabilidad)).

## Alternativas consideradas

### Opción A: Adoptar Stripe (Test Mode) como pasarela principal detrás de `AdaptadorStripeSandbox` (`PAYMENT_GATEWAY=stripe`)
- **Descripción:** Implementar `AdaptadorStripeSandbox` (`src/backend/adaptadores/salida/pasarelas/adaptador-stripe-sandbox.ts`, `nombreProveedor = 'stripe'`) cumpliendo exactamente el puerto `PasarelaPago` (`iniciarCobro`, `consultarEstado`, `solicitarReembolso`) y registrarlo en `RegistroPasarelasPago` (`fabrica-adaptadores.ts`) mediante `.env`. Utiliza Stripe en **Test Mode** (Checkout Sessions / PaymentIntents en COP, Refund API y verificación de firma `Stripe-Signature` en `POST /api/webhooks/pagos/stripe`).
- **Ventajas:**
  - **Configuración inmediata desde el lado de negocio:** Stripe habilita Test Mode con llaves `sk_test_...`, `pk_test_...` y `whsec_...` desde una cuenta de desarrollador gratuita, sin exigir RUT, Cámara de Comercio ni verificación KYB de empresa real (`RN-04`).
  - **Cobertura completa de reglas de negocio:** tarjetas de prueba oficiales para cobros aprobados, rechazados y pendientes/asíncronos, consulta activa por identificador de sesión/intención, webhooks firmados (compatibles con `stripe listen` y túneles HTTPS) y reembolsos reales vía API (`POST /v1/refunds`).
  - **Prueba real de la Arquitectura Hexagonal (`EAC-01`, `RT-02`):** el cambio de proveedor ocurre únicamente en `adaptadores/salida/pasarelas/`, `adaptadores/entrada/http/rutas-webhooks-pagos.ts`, `configuracion/fabrica-adaptadores.ts` y `.env.example`, con **0 archivos modificados dentro de `src/backend/hexagono/`**.
- **Desventajas:**
  - Requiere implementar el nuevo adaptador en código (asignado a **Milton**, `@Molton321`, en PR dedicado) y actualizar la documentación arquitectónica.
  - Mantiene dependencia de conectividad a internet y disponibilidad de `api.stripe.com` durante la demostración en vivo (mitigada por la segunda pasarela simulada definida en [ADR-011](ADR-011-segunda-pasarela-simulada-respaldo.md)).

### Opción B: Mantener ePayco Sandbox y/o Wompi Sandbox intentando completar el registro comercial
- **Ventajas:**
  - Aprovecharía los adaptadores ya escritos en Iteración 1 y PR `#47`.
- **Desventajas:**
  - Bloqueador administrativo inviable en el calendario del curso: el equipo estudiantil no dispone de RUT empresarial, Cámara de Comercio ni cuenta bancaria comercial para habilitar y operar cuentas válidas en demostración.

### Opción C: Descartar toda pasarela externa y usar únicamente una pasarela simulada local
- **Ventajas:**
  - Cero dependencia de red o cuentas externas.
- **Desventajas:**
  - Debilita la evidencia de integración real contra una API externa con webhooks firmados y reembolsos remotos (`RT-06`), cuando Stripe Test Mode resuelve el problema comercial sin costo.

## Decisión
Se elige la **Opción A**: adoptar **Stripe (Test Mode)** como pasarela de pago principal configurada mediante `PAYMENT_GATEWAY=stripe`, en reemplazo de ePayco Sandbox definido originalmente en [ADR-006](ADR-006-integracion-pasarelas-pago.md).

1. **Inmutabilidad del núcleo:** Los puertos `PasarelaPago` y `RegistroPasarelasPago` (`src/backend/hexagono/puertos/salida/pasarela-pago.ts`) y los casos de uso `ServicioPagarReserva` (`CU-05`), `ServicioProcesarConfirmacionPago` (`CU-06`) y `CancelarEvento` (`CU-07`) **no se modifican**.
2. **Responsabilidad de implementación:** **Milton (`@Molton321`)**, como Gerente de desarrollo y Gerente de soporte, implementará `AdaptadorStripeSandbox` (`nombreProveedor = 'stripe'`), su registro en `fabrica-adaptadores.ts`, el soporte de webhook firmado en `POST /api/webhooks/pagos/stripe` y la actualización de `.env.example` (`STRIPE_SECRET_KEY`, `STRIPE_PUBLISHABLE_KEY`, `STRIPE_WEBHOOK_SECRET`, `STRIPE_CURRENCY`) en un PR de código dedicado verificando `0` cambios en `src/backend/hexagono/` y `0 violations` en `dependency-cruiser`.
3. **Respaldo y segunda pasarela:** La segunda pasarela intercambiable por `.env` y mecanismo de respaldo operativo se formaliza de forma independiente en [ADR-011](ADR-011-segunda-pasarela-simulada-respaldo.md).

Responde a [RT-02](../drivers.md#3-restricciones), [RT-06](../drivers.md#3-restricciones), [RN-04](../drivers.md#3-restricciones), [EAC-01](../drivers.md#eac-01-mantenibilidad-modularidad-y-modificabilidad), [EAC-03](../drivers.md#eac-03-fiabilidad-tolerancia-a-fallos-en-confirmación-tardía-y-cancelaciones), [PA-05](../drivers.md#4-preocupaciones-arquitectónicas), `CU-05`, `CU-06` y `CU-07`.

## Consecuencias

### Positivas
- Elimina el bloqueo de requisitos legales/comerciales de negocio (RUT, Cámara de Comercio, KYC) manteniendo una integración real contra una pasarela reconocida a costo cero (`RN-04`).
- Valida en un escenario real y no planeado la hipótesis central del proyecto (`EAC-01`, `OB-03`): cambiar la pasarela principal por razones externas de negocio no impacta ni una sola línea del núcleo (`src/backend/hexagono/`).
- Mejora la confiabilidad técnica de pruebas locales gracias a tarjetas deterministas, API nativa de reembolsos y reenvío de webhooks con `stripe listen`.

### Negativas y costos aceptados
- **Retrabajo acotado en adaptadores:** el esfuerzo invertido en `AdaptadorEpaycoSandbox` y `AdaptadorWompiSandbox` queda como referencia histórica y requiere que Milton implemente y valide el nuevo adaptador Stripe antes del cierre `v1.0`.
- **Dependencia de red para la pasarela principal:** la operación con `PAYMENT_GATEWAY=stripe` sigue requiriendo acceso HTTPS a `api.stripe.com`.

### Riesgos y mitigación
- **Riesgo:** Falla de red, latencia o indisponibilidad de `api.stripe.com` o del reenvío de webhooks durante la sustentación (`R-02`).
- **Mitigación:** Mantener consulta activa del estado contra Stripe por identificador de sesión/pago además del webhook, y contar con la **Pasarela Simulada** ([ADR-011](ADR-011-segunda-pasarela-simulada-respaldo.md)) activable en `< 2 minutos` cambiando únicamente `PAYMENT_GATEWAY=simulada` en `.env`.

### Vistas afectadas
- [Contexto del sistema (contexto.md)](../contexto.md) y [contexto.puml](../diagramas/contexto.puml)
- [Vista lógica (01-logica.md)](../vistas/01-logica.md) *(atributo `proveedor` en `Pago` y entidad `Reembolso`)*
- [Vista de procesos (02-procesos.md)](../vistas/02-procesos.md) y [02-procesos.puml](../diagramas/02-procesos.puml)
- [Vista de desarrollo (03-desarrollo.md)](../vistas/03-desarrollo.md) y [03-desarrollo.puml](../diagramas/03-desarrollo.puml)
- [Vista física (04-fisica.md)](../vistas/04-fisica.md) y [04-fisica.puml](../diagramas/04-fisica.puml)
- Diagramas de secuencia `cu05`, `cu06` y `cu07`
