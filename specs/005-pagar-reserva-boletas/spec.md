# language: es
# Traza: CU-05, EAC-01, EAC-05, RT-02, RT-04, RT-06, RN-02, ADR-001, ADR-006, ADR-010, ADR-011, ADR-007, ADR-008

Característica: Pagar reserva y emitir boletas con código QR
  Como Comprador con una reserva vigente
  quiero pagar electrónicamente mis boletas reservadas a través de la pasarela configurada
  para recibir mis boletas digitales con código único y código QR por notificación sin riesgo de doble pago.

  Escenario: Pago aprobado dentro del plazo emite boletas con códigos aleatorios y QR enviados por mensajería
    Dado una Reserva VIGENTE de 2 boletas por 30000 COP dentro del plazo de 10 minutos y antes de la hora de inicio del Evento según el Reloj
    Cuando el Comprador paga la Reserva y la Pasarela de pago configurada responde APROBADO
    Entonces el Pago queda registrado en estado APROBADO con el nombre del proveedor que lo procesó
    Y la Reserva cambia a estado CONFIRMADA
    Y se emiten exactamente 2 Boletas, cada una con un código único, aleatorio y no consecutivo (EAC-05) y su imagen de código QR generada por el sistema
    Y el Servicio de mensajería configurado envía al Comprador la notificación con sus 2 Boletas y sus códigos QR

  Escenario: Pago rechazado mantiene la reserva vigente y permite reintentar dentro de los 10 minutos
    Dado una Reserva VIGENTE dentro del plazo de 10 minutos según el Reloj
    Cuando el Comprador intenta pagar y la Pasarela de pago responde RECHAZADO
    Entonces el Pago queda registrado en estado RECHAZADO
    Y la Reserva permanece en estado VIGENTE conservando su fecha de vencimiento original
    Y el Comprador puede iniciar un nuevo intento de pago mientras no venzan los 10 minutos

  Escenario: Pago pendiente bloquea nuevos intentos de pago sobre la misma reserva para evitar doble pago
    Dado una Reserva VIGENTE cuyo intento de Pago actual se encuentra en estado PENDIENTE de confirmación por la Pasarela de pago
    Cuando el Comprador intenta iniciar otro Pago sobre la misma Reserva antes de recibir respuesta
    Entonces el sistema rechaza el nuevo intento indicando que existe un pago pendiente en curso
    Y el reloj de vencimiento de 10 minutos de la Reserva continúa corriendo normalmente

  Escenario: Rechazar intento de pago sobre una reserva vencida o después de la hora de inicio del evento
    Dado una Reserva cuyo plazo de 10 minutos ya venció según el Reloj, o un Evento que ya alcanzó su hora de inicio
    Cuando el Comprador intenta iniciar un pago para esa Reserva
    Entonces el sistema rechaza el intento de pago indicando que la reserva venció o que la venta está cerrada
    Y no inicia ninguna transacción con la Pasarela de pago

  Escenario: Intercambio de pasarela de pago y servicio de mensajería sin modificar el núcleo (EAC-01)
    Dado el sistema funcionando con Stripe Test Mode (o Pasarela Simulada) y Resend (o SMTP / Nodemailer) configurados mediante variables de entorno
    Cuando se configura otra implementación de PasarelaPago o ServicioMensajeria en `.env` y se reinicia el sistema
    Entonces el caso de uso PagarReserva ejecuta el cobro y envío con los nuevos proveedores en menos de 2 minutos
    Y el núcleo del sistema (`src/backend/hexagono/`) tiene 0 archivos modificados en Git
