# ADR-011: Adoptar Pasarela de Pago Simulada como segunda pasarela configurable y mecanismo de respaldo operativo

## Estado
**Aceptado** — 2026-12-09 *(Reemplaza parcialmente a [ADR-006](ADR-006-integracion-pasarelas-pago.md) en la selección de la segunda pasarela; complementa a [ADR-010](ADR-010-reemplazo-pasarela-principal-stripe.md))*

## Contexto
Como resultado de la reunión extraordinaria del equipo del **09/12/2026** (convocada por **Alejandro**, `@AlejoPress4`, con **Juan Manuel**, `@Aguirre1124`, y **Milton**, `@Molton321`), se decidió reemplazar las pasarelas locales (ePayco y Wompi) al comprobar que sus requisitos de datos comerciales/legales de negocio (RUT, registro mercantil y validación de comercio real) bloquean su operación por parte de un equipo universitario sin empresa constituida ([RN-04](../drivers.md#3-restricciones)).

Habiéndose seleccionado **Stripe (Test Mode)** como pasarela principal ([ADR-010](ADR-010-reemplazo-pasarela-principal-stripe.md)), el sistema sigue necesitando una **segunda implementación de `PasarelaPago`** seleccionable exclusivamente vía `.env` por dos motivos complementarios:
1. **Cumplimiento verificable de modificabilidad (`RT-02`, `EAC-01`):** demostrar el intercambio efectivo entre dos pasarelas distintas (`PAYMENT_GATEWAY=stripe` ↔ `PAYMENT_GATEWAY=simulada`) en menos de 2 minutos editando únicamente `.env` y con **0 archivos modificados en `src/backend/hexagono/`**.
2. **Respaldo de contingencia en vivo (`R-02`, `EAC-03`):** disponer de un adaptador completamente operativo sin dependencia de internet ni de servicios de terceros en caso de que Stripe presente fallos de conectividad, límites temporales o problemas de webhook durante la demostración y sustentación final, permitiendo además reproducir de forma determinista los escenarios `APROBADO`, `RECHAZADO`, `PENDIENTE`, confirmación tardía (`CU-06`) y reembolso por el mismo proveedor (`CU-07`).

## Alternativas consideradas

### Opción A: Implementar `AdaptadorPasarelaSimulada` (`PAYMENT_GATEWAY=simulada`) como segunda pasarela configurable y respaldo operativo
- **Descripción:** Implementar `AdaptadorPasarelaSimulada` (`src/backend/adaptadores/salida/pasarelas/adaptador-pasarela-simulada.ts`, `nombreProveedor = 'simulada'`) cumpliendo el puerto `PasarelaPago` (`iniciarCobro`, `consultarEstado`, `solicitarReembolso`) y registrándolo en `RegistroPasarelasPago` (`fabrica-adaptadores.ts`) junto a `AdaptadorStripeSandbox`. Permite controlar de forma determinista el resultado del cobro (`APROBADO`, `RECHAZADO`, `PENDIENTE`), disparar confirmaciones/webhooks locales (`/api/webhooks/pagos/simulada`) y ejecutar reembolsos inmediatos trazables sin llamadas de red externas.
- **Ventajas:**
  - **Cero fricción comercial ni de red:** no exige registro mercantil, cuentas bancarias ni conectividad externa (`RN-04`).
  - **Respaldo inmediato de sustentación (`R-02`):** si Stripe o la red fallan durante la demostración, cambiar `PAYMENT_GATEWAY=simulada` en `.env` y reiniciar mantiene el 100 % del flujo de compra, boletas QR, confirmación tardía y reembolsos funcionando en `< 2 minutos`.
  - **Consistencia arquitectónica comprobada:** replica exactamente el mismo patrón de adaptador simulado detrás de un puerto que el equipo ya aplica con éxito en `AdaptadorSIASimulado` ([ADR-009](ADR-009-acceso-actores-y-sia-simulado.md)) y `RelojControlable` ([ADR-008](ADR-008-reloj-como-puerto.md)), manteniendo **0 cambios en `src/backend/hexagono/`**.
  - **Pruebas deterministas de `EAC-03`:** facilita demostrar confirmaciones tardías con `RelojControlable` + pago `PENDIENTE` + reembolso automático sin depender de demoras aleatorias de un sandbox externo.
- **Desventajas:**
  - No realiza llamadas HTTPS reales a un proveedor externo (aspecto ya cubierto por la pasarela principal **Stripe Test Mode** en `ADR-010`).
  - Exige transparencia documental para distinguir claramente qué pasarela es externa en nube (`stripe`) y cuál es simulada local (`simulada`).

### Opción B: Integrar una segunda pasarela externa en Sandbox (Wompi, MercadoPago o PayU)
- **Ventajas:**
  - Dos integraciones HTTP contra terceros en nube.
- **Desventajas:**
  - Reintroduce barreras de datos comerciales/verificación KYC en pasarelas locales o duplica el riesgo de fallos de cuentas/webhooks externos en la recta final de la Iteración 2, sin proveer ningún respaldo offline si falla la red durante la sustentación.

### Opción C: Operar únicamente con Stripe Test Mode sin segunda pasarela
- **Ventajas:**
  - Menor cantidad de código de adaptadores.
- **Desventajas:**
  - Incumple [RT-02](../drivers.md#3-restricciones) y [EAC-01](../drivers.md#eac-01-mantenibilidad-modularidad-y-modificabilidad), al no existir una segunda implementación de `PasarelaPago` para demostrar el intercambio por `.env`, y deja la demostración expuesta a un único punto de fallo externo.

## Decisión
Se elige la **Opción A**: adoptar **`AdaptadorPasarelaSimulada`** (`PAYMENT_GATEWAY=simulada`) como segunda pasarela de pago configurable y mecanismo oficial de respaldo operativo frente a **Stripe (Test Mode)** ([ADR-010](ADR-010-reemplazo-pasarela-principal-stripe.md)), reemplazando a la segunda pasarela Sandbox externa definida en [ADR-006](ADR-006-integracion-pasarelas-pago.md).

1. **Inmutabilidad del núcleo:** `AdaptadorPasarelaSimulada` implementa exclusivamente el puerto `PasarelaPago` (`src/backend/hexagono/puertos/salida/pasarela-pago.ts`) y se registra en `RegistroPasarelasPago` (`fabrica-adaptadores.ts`) sin modificar ningún archivo de `src/backend/hexagono/`.
2. **Responsabilidad de implementación y parametrización:** **Milton (`@Molton321`)**, como Gerente de desarrollo y Gerente de soporte, implementará `AdaptadorPasarelaSimulada` (`nombreProveedor = 'simulada'`), su integración en `fabrica-adaptadores.ts`, el endpoint de confirmación/webhook correspondiente (`/api/webhooks/pagos/simulada`) y sus variables de configuración en `.env.example` (p. ej. `SIMULATED_GATEWAY_DEFAULT_STATUS=APROBADO|RECHAZADO|PENDIENTE` y `SIMULATED_GATEWAY_WEBHOOK_SECRET`) en el PR de implementación dedicado, manteniendo trazabilidad de reembolsos por proveedor original (`stripe` o `simulada`).
3. **Retiro ordenado de adaptadores previos:** En dicho PR de implementación, Milton retirará o sustituirá los adaptadores `epayco`/`wompi` que ya no operan por la restricción comercial, adjuntando la evidencia obligatoria de `git diff --stat` (`0` cambios en `src/backend/hexagono/`) y `npm run arch:check` (`0 violations`).

Responde a [RT-02](../drivers.md#3-restricciones), [RT-06](../drivers.md#3-restricciones), [RN-04](../drivers.md#3-restricciones), [EAC-01](../drivers.md#eac-01-mantenibilidad-modularidad-y-modificabilidad), [EAC-03](../drivers.md#eac-03-fiabilidad-tolerancia-a-fallos-en-confirmación-tardía-y-cancelaciones), [PA-05](../drivers.md#4-preocupaciones-arquitectónicas), `R-02`, `CU-05`, `CU-06` y `CU-07`.

## Consecuencias

### Positivas
- Garantiza continuidad de la demostración y sustentación incluso sin conexión o ante fallos externos de Stripe (`R-02`).
- Demuestra de manera tangible y auditable `RT-02` y `EAC-01`: alternar entre `PAYMENT_GATEWAY=stripe` y `PAYMENT_GATEWAY=simulada` solo modifica `.env` y preserva `0` cambios en el núcleo.
- Permite validar de forma 100 % determinista pagos `PENDIENTE`, confirmaciones tardías con `RelojControlable` (`CU-06`) y reembolsos por el mismo proveedor original (`CU-07`) aunque la pasarela activa haya cambiado.

### Negativas y costos aceptados
- **Alcance simulado:** `AdaptadorPasarelaSimulada` no procesa tarjetas en un servidor bancario externo; por ello no se presenta como sustituto de la integración real, sino como segunda implementación del puerto y respaldo operativo complementario a `Stripe (Test Mode)` (`ADR-010`).
- **Esfuerzo adicional para Milton:** suma la construcción y prueba del adaptador simulado en la recta final de la Iteración 2, aunque su complejidad técnica es acotada (`<= 4 h`) al no depender de SDKs ni cuentas de terceros.

### Riesgos y mitigación
- **Riesgo:** Que el adaptador simulado exponga atajos o comportamientos que filtren lógica simulada hacia el dominio o la UI.
- **Mitigación:** Encapsular toda lógica de simulación dentro de `src/backend/adaptadores/salida/pasarelas/adaptador-pasarela-simulada.ts`, respetando estrictamente los DTOs de `PasarelaPago` y validando en PR con `npm run arch:check` (`0 violations`) y revisión de **Juan Manuel** (Gerente de calidad y proceso).

### Vistas afectadas
- [Contexto del sistema (contexto.md)](../contexto.md) y [contexto.puml](../diagramas/contexto.puml)
- [Vista lógica (01-logica.md)](../vistas/01-logica.md) *(atributo `proveedor` en `Pago` y entidad `Reembolso`)*
- [Vista de procesos (02-procesos.md)](../vistas/02-procesos.md) y [02-procesos.puml](../diagramas/02-procesos.puml)
- [Vista de desarrollo (03-desarrollo.md)](../vistas/03-desarrollo.md) y [03-desarrollo.puml](../diagramas/03-desarrollo.puml)
- [Vista física (04-fisica.md)](../vistas/04-fisica.md) y [04-fisica.puml](../diagramas/04-fisica.puml)
- Diagramas de secuencia `cu05`, `cu06` y `cu07`
