# Documento de visión: Sistema de Boletería para Eventos Culturales de la Universidad

> **Enunciado.** La universidad organiza conciertos, obras de teatro y conferencias abiertos a estudiantes, egresados y público general. Hoy las boletas se venden en efectivo en una taquilla y se controlan con listas impresas: hay filas largas y se venden más boletas que cupos. La universidad quiere vender en línea y cobrar por medios electrónicos, con una arquitectura que permita cambiar o integrar fácilmente la pasarela de pago y el servicio de mensajería sin modificar el dominio ni los casos de uso.

## 1. Problema u oportunidad

Actualmente, la gestión y venta de boletería para los eventos culturales universitarios depende de pagos en efectivo en taquilla física y controles manuales en listas impresas, lo que genera largas filas, errores en la aplicación de tarifas preferenciales para estudiantes y egresados, y sobreventa por encima del aforo real de las localidades. Construir una solución web en línea con cobro electrónico, emisión digital de boletas con código QR y un núcleo desacoplado de sus proveedores externos permite eliminar la sobreventa, agilizar el acceso del público y garantizar que la universidad pueda cambiar de pasarela de pago o servicio de mensajería en el futuro sin reescribir su lógica de negocio.

## 2. Objetivos de negocio

| ID | Objetivo de negocio (medible) | Atributo de calidad que implica |
| :--- | :--- | :--- |
| **OB-01** | Eliminar la sobreventa de boletas logrando **0 ventas por encima del aforo** en el 100 % de los eventos publicados desde la primera semana de operación. | Fiabilidad (ausencia de fallos) y Seguridad (integridad) |
| **OB-02** | Reducir en al menos un **80 % el tiempo total de compra** de boletas frente a la taquilla presencial, habilitando reservas y entrega digital 24/7 hasta la hora de inicio del evento. | Eficiencia de desempeño (comportamiento temporal) y Capacidad de interacción |
| **OB-03** | Garantizar independencia frente a proveedores externos permitiendo sustituir la pasarela de pago o el servicio de mensajería en **menos de 1 día de ingeniería** sin modificar el dominio ni los casos de uso. | Mantenibilidad (modularidad y modificabilidad) |
| **OB-04** | Aplicar con **100 % de exactitud** los descuentos institucionales (50 % estudiante, 30 % egresado, 50 % si es ambos) sobre máximo 1 boleta por evento por comprador mediante consulta al SIA. | Compatibilidad (interoperabilidad) y Adecuación funcional |
| **OB-05** | Proteger el recaudo y la confianza del público asegurando **0 cobros aprobados sin boleta emitida ni reembolso tramitado** en escenarios de confirmación tardía o cancelación de evento. | Fiabilidad (tolerancia a fallos) y Seguridad (responsabilidad) |

## 3. Alcance

### Qué SÍ incluye (MVP)
- **Parte de administración (Organizador):** inicio de sesión seguro (JWT), registro y edición de eventos con localidades (aforo y precio en COP) en estado borrador, publicación en cartelera (bloqueando cambios en localidades tras publicar) y cancelación de eventos con anulación de reservas, reembolso automático por el mismo medio de pago y notificación a compradores.
- **Parte de usuario (Comprador):** consulta de cartelera de eventos publicados con cupo disponible real, identificación sin contraseña (documento, correo y celular), reserva de 1 a 4 boletas (máximo 4 por evento sumando vigentes y pagadas) con bloqueo temporal de 10 minutos y cálculo automático de descuento SIA en máximo 1 boleta por evento.
- **Pagos, confirmación tardía y boletas QR:** pago electrónico mediante pasarela intercambiable por configuración (**Stripe Test Mode** como pasarela principal y **Pasarela Simulada** como segunda pasarela configurable y respaldo operativo, conforme a `ADR-010` y `ADR-011`), control de estados `aprobado`, `rechazado` y `pendiente` evitando doble pago, manejo de confirmación tardía (confirmar si hay cupo antes del inicio o reembolsar y notificar), generación de boletas con código único aleatorio no consecutivo + imagen QR, y envío por servicio de mensajería intercambiable (**Resend** y **SMTP / Nodemailer**, `ADR-007`).
- **Soporte de demostración:** puerto de `Reloj` con adaptador de sistema y adaptador controlable (visible en interfaz cuando `CLOCK_MODE=controllable`), SIA simulado y script de datos de demostración.

### Qué NO incluye (fuera de alcance del MVP)
- Selección gráfica de sillas numeradas (el aforo se controla únicamente por localidad).
- Registro con contraseña, perfiles avanzados o recuperación de clave para compradores.
- Aplicación móvil nativa (iOS/Android) o escáner físico de taquilla en puerta.
- Reportería financiera avanzada, facturación electrónica DIAN, cupones promocionales o devoluciones parciales a petición del comprador.
- Despliegue multi-región de alta disponibilidad ni arquitectura distribuida por microservicios.

## 4. Stakeholders

| ID | Nombre / rol | Tipo | Preocupaciones principales | Poder / interés |
| :--- | :--- | :--- | :--- | :--- |
| **ST-01** | Dirección de Bienestar / Área Cultural (Patrocinador) | Negocio | Eliminar filas y sobreventa, no depender de un único proveedor de pagos/mensajería, cumplir presupuesto cero. | Alto poder / Alto interés *(Gestionar de cerca)* |
| **ST-02** | Organizador de eventos | Negocio | Crear y publicar eventos con localidades sin errores, impedir cambios tras publicar y cancelar eventos reembolsando correctamente. | Alto poder / Alto interés *(Gestionar de cerca)* |
| **ST-03** | Comprador (estudiante, egresado y público general) | Negocio | Comprar rápido sin crear contraseña, recibir su descuento institucional correcto y obtener sus boletas con QR sin cobros dobles. | Bajo poder / Alto interés *(Mantener informado)* |
| **ST-04** | Equipo de desarrollo (Milton, Juan Manuel, Alejandro) | Técnico | Mantener el núcleo limpio y desacoplado, trabajar en paralelo bajo SDD en 2 semanas y defender el código en 15 minutos. | Alto poder / Alto interés *(Gestionar de cerca)* |
| **ST-05** | Docente evaluador / Arquitecto revisor | Técnico | Verificar cumplimiento estricto de la regla de dependencia, cambio de pasarela/mensajería sin tocar núcleo en Git, reloj como puerto y trazabilidad SDD/TSPi. | Alto poder / Alto interés *(Gestionar de cerca)* |
| **ST-06** | Administrador de TI / Infraestructura | Técnico | Despliegue reproducible desde cero mediante `README.md`, base de datos relacional estándar y configuración externa sin recompilar código. | Alto poder / Bajo interés *(Mantener satisfecho)* |
| **ST-07** | Responsable técnico del SIA y proveedores externos (Stripe Test Mode, Pasarela Simulada, Resend, SMTP / Nodemailer) | Técnico | Integración por contratos bien aislados en adaptadores, tolerancia a webhooks tardíos y respeto a límites de sandbox/API. | Bajo poder / Bajo interés *(Monitorear)* |

## 5. Restricciones

| ID | Restricción | Quién la impone | Por qué |
| :--- | :--- | :--- | :--- |
| **RT-01** | Elegir y justificar en ADR entre Arquitectura Hexagonal o Clean Architecture; el núcleo no depende de frameworks, BD, web ni proveedores y solo se comunica por puertos. | Docente / Guía del proyecto | Garantizar desacoplamiento real verificable en el grafo de imports (30 % de la evaluación). |
| **RT-02** | Cambiar o integrar la pasarela de pago y el servicio de mensajería agregando adaptadores y editando solo configuración (`.env`), sin modificar ningún archivo del núcleo en el historial de Git. | Docente / Guía del proyecto | Demostrar modificabilidad arquitectónica real en código y en el historial de commits. |
| **RT-03** | Persistir los datos del sistema en una base de datos relacional elegida y justificada en ADR. | Docente / Guía del proyecto | Asegurar modelo relacional estructurado e integridad transaccional de cupos y pagos. |
| **RT-04** | Modelar el tiempo como un puerto con dos adaptadores (`RelojSistema` y `RelojControlable`). | Docente / Guía del proyecto | Demostrar en vivo el vencimiento de reservas a 10 min y el cierre de ventas sin esperar. |
| **RT-05** | Entregar interfaz web funcional (organizador y comprador) conectada al mismo núcleo, script de datos demo (incluyendo SIA simulado) y `README.md` ejecutable desde cero. | Docente / Guía del proyecto | Exigencia de producto funcional de principio a fin (30 % de la evaluación). |
| **RT-06** | Integrar **Stripe (Test Mode)** como pasarela principal y **Pasarela Simulada** como segunda pasarela configurable y respaldo operativo (`ADR-010`, `ADR-011`), junto con **Resend** y **SMTP / Nodemailer** en mensajería (`ADR-007`), todo intercambiable por configuración `.env`. *(Actualizada el 09/12/2026 desde ePayco/Wompi al comprobar que las pasarelas locales exigen datos formales de negocio que el equipo no posee.)* | Equipo de desarrollo (`alineacion-inicial.md`, `ADR-010`, `ADR-011`) | Entregar integración real sin barreras comerciales, disponer de respaldo operativo y evidenciar el cambio sin tocar núcleo en Git. |
| **RN-01** | Equipo de 3 integrantes (Milton, Juan Manuel y Alejandro) en 2 iteraciones de 1 semana (54 h netas totales; 27 h/iteración), cubriendo los 5 roles TSPi con dobles asignaciones explícitas. | Curso / Conformación del equipo | Condiciona la complejidad máxima asumible y exige un diseño pragmático y mantenible. |
| **RN-02** | Cumplir íntegramente las 10 reglas de negocio de boletería cultural definidas en el enunciado. | Universidad / Guía del proyecto | Constituyen el comportamiento obligatorio del producto evaluado. |
| **RN-03** | Desarrollar con SDD (*spec-anchored*), 4 archivos por caso de uso, 1 sesión/commit por tarea y tablero GitHub Projects con sub-issues de máximo 4 horas. | Docente / Guía del proyecto | Garantizar trazabilidad completa y control de calidad del proceso (25 % de la evaluación). |
| **RN-04** | Alcance estrictamente acotado a MVP y costo cero en licencias comerciales (solo software libre y cuentas sandbox/gratuitas). | Equipo / Contexto académico | Evitar desbordamiento de alcance y dependencias pagas. |

## 6. Supuestos y riesgos iniciales

### Supuestos

| ID | Lo que el enunciado no dice | Supuesto adoptado | Validar con |
| :--- | :--- | :--- | :--- |
| **S-01** | Cómo se autentica el organizador frente a la parte de administración. | Inicio de sesión simple con correo, contraseña (hash) y JWT; organizador inicial creado por el script de datos de demostración. | Docente / Equipo |
| **S-02** | Si el descuento de 1 boleta por evento del comprador se conserva al comprar en dos reservas separadas. | El sistema verifica si el documento ya tiene descuento aplicado en una reserva vigente o boleta pagada del mismo evento; solo 1 boleta en total recibe descuento por evento. | Docente / Regla de tarifas |
| **S-03** | Cómo se notifica el QR al comprador si el servicio de mensajería es correo electrónico (Resend). | La notificación incluye los datos del evento, los códigos únicos de cada boleta y la imagen QR embebida/adjunta generada por el sistema. | Equipo (`ADR-007`) |
| **S-04** | Qué ocurre con el envío de webhooks de Stripe Test Mode cuando el backend corre en una máquina local. | Se utilizará reenvío local con Stripe CLI (`stripe listen`) o túnel HTTPS temporal (`cloudflared`/`ngrok`) y verificación activa contra el API de Stripe por referencia de sesión/pago, más soporte local inmediato al operar con `Pasarela Simulada` (`ADR-010`, `ADR-011`). | Gerente de desarrollo |
| **S-05** | Volumen esperado de concurrencia en eventos universitarios típicos. | Hasta 30 usuarios concurrentes en operación normal y picos breves de 20 solicitudes simultáneas sobre últimos cupos. | Dirección Cultural / Equipo |
| **S-06** | Formato de moneda y zona horaria de los eventos. | Todos los precios son enteros en pesos colombianos (COP) y las fechas/horas operan en zona horaria `America/Bogota` (UTC-5). | Equipo |

### Riesgos iniciales

| ID | Riesgo inicial | Objetivo afectado | Mitigación |
| :--- | :--- | :--- | :--- |
| **R-01** | Desbordamiento de alcance (sobre-ingeniería) con 3 personas en 2 semanas. | OB-02, OB-03 | Acotar estrictamente el alcance MVP en `vision.md`, priorizar con matriz en `drivers.md` y limitar sub-issues a <= 4 h. |
| **R-02** | Bloqueo por requisitos de datos de negocio en pasarelas locales (ePayco/Wompi) o fallos de red/webhooks en Stripe Test Mode durante la sustentación. | OB-05 | Mitigado el 09/12/2026 migrando la pasarela principal a **Stripe Test Mode** (`ADR-010`, sin requisitos comerciales de RUT/KYB) e incorporando **Pasarela Simulada** (`ADR-011`) como segunda pasarela intercambiable y respaldo operativo offline en `< 2 min` vía `.env`. |
| **R-03** | Restricción de destinatarios en el plan gratuito de Resend sin dominio verificado. | OB-02, OB-05 | Configurar correos de prueba autorizados en el script de datos demo y contemplar el segundo adaptador de mensajería en Iteración 2. |
| **R-04** | Fuga accidental de dependencias de frameworks o BD hacia el núcleo (`hexagono/`). | OB-03 | Verificación automática con `dependency-cruiser` y `grep` obligatoria en cada PR ([checklist-pr.md](equipo/checklist-pr.md)). |
| **R-05** | Condiciones de carrera al reservar los últimos cupos de una localidad. | OB-01 | Transacciones ACID con bloqueo pesimista por fila (`SELECT ... FOR UPDATE`) en PostgreSQL (`ADR-005`). |
| **R-06** | Desincronización entre `docs/`, `specs/` y `src/` al iterar rápido con IA. | OB-03 | Disciplina SDD *spec-anchored*: una tarea por sesión, revisión humana por rol TSPi y actualización de `spec.md` en el mismo commit si cambia el comportamiento. |
