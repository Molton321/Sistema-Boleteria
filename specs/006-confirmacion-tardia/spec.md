# language: es
# Traza: CU-06, EAC-03, EAC-01, EAC-05, RT-02, RT-04, RN-02, ADR-001, ADR-005, ADR-006, ADR-007, ADR-008

Característica: Procesar confirmación tardía de pago
  Como sistema de boletería cultural que recibe confirmaciones de la Pasarela de pago
  quiero evaluar el estado del Pago, la vigencia de la Reserva, el cupo disponible y la hora de inicio del Evento según el Reloj
  para confirmar la compra si aún hay cupo antes del inicio del Evento o ejecutar un Reembolso automático por el mismo proveedor y notificar al Comprador, evitando pagos aprobados sin Boleta ni Reembolso.

  Escenario: Confirmación tardía aprobada con cupo disponible antes de la hora de inicio del Evento confirma la compra
    Dado un Evento PUBLICADO con inicio a las 19:00 y una Localidad con aforo 10 y 3 cupos disponibles según el Reloj
    Y una Reserva de 2 boletas por 30000 COP cuyo plazo de 10 minutos venció a las 18:10 y cuyo Pago se encuentra en estado PENDIENTE con proveedor "epayco"
    Cuando llega a las 18:15 una confirmación APROBADO para ese Pago según el Reloj
    Entonces el Pago cambia a estado APROBADO conservando su proveedor "epayco"
    Y la Reserva cambia a estado CONFIRMADA
    Y se emiten exactamente 2 Boletas, cada una con código único, aleatorio y no consecutivo (EAC-05) y su imagen de código QR generada por el sistema
    Y el cupo disponible de la Localidad se reduce a 1
    Y el Servicio de mensajería envía al Comprador la notificación con sus 2 Boletas y sus códigos QR

  Escenario: Confirmación tardía aprobada sin cupo disponible dispara Reembolso automático y notificación (EAC-03)
    Dado un Evento PUBLICADO con inicio a las 19:00 y una Localidad con aforo 4 y solo 1 cupo disponible según el Reloj
    Y una Reserva de 2 boletas por 30000 COP cuyo plazo de 10 minutos venció a las 18:10 y cuyo Pago se encuentra en estado PENDIENTE con proveedor "epayco"
    Cuando llega a las 18:15 una confirmación APROBADO para ese Pago según el Reloj
    Entonces el sistema no emite ninguna Boleta y el cupo disponible de la Localidad permanece en 1
    Y la Reserva queda en estado VENCIDA
    Y el sistema solicita un Reembolso automático por 30000 COP a la Pasarela de pago "epayco" y registra el Reembolso con motivo "CONFIRMACION_TARDIA"
    Y el Pago cambia a estado REEMBOLSADO (0 pagos aprobados sin Boleta ni Reembolso)
    Y el Servicio de mensajería envía al Comprador la notificación informando el Reembolso automático

  Escenario: Confirmación tardía aprobada desde o después de la hora de inicio del Evento dispara Reembolso automático (EAC-03)
    Dado un Evento PUBLICADO con inicio a las 19:00 y una Localidad con 10 cupos disponibles
    Y una Reserva de 1 boleta por 20000 COP cuyo Pago se encuentra en estado PENDIENTE con proveedor "epayco"
    Cuando llega a las 19:00 o después una confirmación APROBADO para ese Pago según el Reloj
    Entonces el sistema no confirma la Reserva ni emite ninguna Boleta aunque exista cupo disponible
    Y la Reserva queda en estado VENCIDA
    Y el sistema solicita un Reembolso automático por 20000 COP al proveedor "epayco" y registra el Reembolso con motivo "CONFIRMACION_TARDIA"
    Y el Pago cambia a estado REEMBOLSADO
    Y el Servicio de mensajería envía al Comprador la notificación informando el Reembolso automático por cierre de venta

  Escenario: Reembolso automático usa siempre el proveedor original del Pago aunque cambie la Pasarela de pago activa
    Dado un Evento PUBLICADO con inicio a las 19:00 y una Localidad con 0 cupos disponibles
    Y un Pago en estado PENDIENTE por 40000 COP registrado originalmente con proveedor "epayco" sobre una Reserva ya vencida
    Y la Pasarela de pago activa configurada actualmente en el sistema cambió a otro proveedor distinto de "epayco"
    Cuando llega a las 18:20 una confirmación APROBADO para ese Pago según el Reloj
    Entonces el Reembolso automático por 40000 COP se tramita exclusivamente a través de la Pasarela de pago "epayco"
    Y el Reembolso queda registrado con proveedor "epayco" y el Pago cambia a estado REEMBOLSADO
    Y el Servicio de mensajería notifica al Comprador el Reembolso realizado por "epayco"

  Escenario: Confirmación tardía sobre un Evento CANCELADO dispara Reembolso automático y notificación
    Dado un Evento en estado CANCELADO con una Reserva en estado ANULADA cuyo Pago permanecía en estado PENDIENTE por 25000 COP con proveedor "epayco"
    Cuando llega una confirmación APROBADO para ese Pago según el Reloj
    Entonces el sistema no emite ninguna Boleta
    Y el sistema solicita un Reembolso automático por 25000 COP al proveedor "epayco" y registra el Reembolso
    Y el Pago cambia a estado REEMBOLSADO
    Y el Servicio de mensajería notifica al Comprador el Reembolso automático

  Escenario: Confirmación aprobada dentro del plazo de 10 minutos y antes del inicio del Evento confirma normalmente
    Dado un Evento PUBLICADO con inicio a las 19:00 y una Reserva VIGENTE de 2 boletas por 30000 COP cuyo vencimiento es a las 18:10
    Y un Pago en estado PENDIENTE por 30000 COP asociado a esa Reserva
    Cuando llega a las 18:05 una confirmación APROBADO para ese Pago según el Reloj
    Entonces el Pago cambia a estado APROBADO y la Reserva cambia a estado CONFIRMADA
    Y se emiten las 2 Boletas con código único aleatorio y su imagen de código QR
    Y el Servicio de mensajería envía al Comprador sus 2 Boletas con código QR

  Escenario: Confirmación rechazada actualiza el Pago sin emitir Boletas ni generar Reembolso
    Dado una Reserva asociada a un Pago en estado PENDIENTE
    Cuando llega una confirmación con resultado RECHAZADO para ese Pago según el Reloj
    Entonces el Pago cambia a estado RECHAZADO y no se emiten Boletas ni se registra ningún Reembolso
    Y la Reserva permanece VIGENTE si aún está dentro del plazo de 10 minutos, o queda VENCIDA si el plazo ya expiró según el Reloj

  Escenario: Confirmación duplicada sobre un Pago ya finalizado es idempotente
    Dado un Pago que ya se encuentra en estado APROBADO con sus Boletas emitidas, o en estado REEMBOLSADO con su Reembolso registrado
    Cuando llega nuevamente una confirmación para ese mismo Pago
    Entonces el sistema conserva el estado actual del Pago y de la Reserva sin emitir Boletas duplicadas ni tramitar un segundo Reembolso
