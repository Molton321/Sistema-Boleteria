# language: es
# Traza: CU-07, EAC-01, EAC-03, EAC-05, RT-02, RT-04, RN-02, ADR-006, ADR-007, ADR-008, ADR-009

Característica: Cancelar evento publicado con reembolsos por el mismo medio y notificación
  Como Organizador autenticado
  quiero cancelar un evento publicado
  para retirarlo de la cartelera, anular las reservas vigentes, reembolsar automáticamente los pagos aprobados por su mismo medio de pago y notificar a todos los compradores afectados.

  Escenario: Cancelación exitosa de un evento publicado con reservas vigentes y pagos aprobados
    Dado un Organizador autenticado en el sistema
    Y un Evento "Concierto Sinfónico Universitario" en estado PUBLICADO con fecha futura respecto al Reloj del sistema
    Y una Reserva en estado VIGENTE del Comprador "Laura Gómez" por 2 boletas
    Y una Reserva en estado CONFIRMADA del Comprador "Carlos Ruiz" con un Pago en estado APROBADO por 40000 COP procesado por la pasarela "epayco" y 2 Boletas emitidas
    Cuando el Organizador cancela el Evento
    Entonces el estado del Evento cambia a CANCELADO registrando la fecha de cancelación según el Reloj del sistema
    Y el Evento deja de aparecer visible en la cartelera de compradores y no admite nuevas reservas ni pagos
    Y la Reserva de "Laura Gómez" cambia de estado VIGENTE a ANULADA
    Y se solicita un Reembolso por 40000 COP a la pasarela "epayco" por el Pago de "Carlos Ruiz"
    Y el Pago de "Carlos Ruiz" cambia a estado REEMBOLSADO con su Reembolso registrado por motivo de cancelación de evento
    Y el Servicio de mensajería notifica la cancelación del Evento a "Laura Gómez" y la cancelación con detalle del Reembolso a "Carlos Ruiz"

  Escenario: Cancelación exitosa de un evento publicado sin reservas ni pagos
    Dado un Organizador autenticado en el sistema
    Y un Evento "Conferencia de Arquitectura" en estado PUBLICADO sin ninguna Reserva ni Pago asociado
    Cuando el Organizador cancela el Evento
    Entonces el estado del Evento cambia a CANCELADO
    Y el Evento deja de aparecer visible en la cartelera de compradores
    Y se reportan 0 reservas anuladas, 0 reembolsos procesados y 0 compradores notificados

  Escenario: Reembolso por el mismo medio de pago original con múltiples proveedores (EAC-01, EAC-03)
    Dado un Organizador autenticado en el sistema
    Y un Evento "Obra de Teatro Universitaria" en estado PUBLICADO
    Y un Pago en estado APROBADO de 25000 COP del Comprador "Ana Pérez" procesado por la pasarela "epayco"
    Y un Pago en estado APROBADO de 50000 COP del Comprador "Diego Torres" procesado por la pasarela "wompi"
    Y la Pasarela de pago activa actualmente en la configuración del sistema es "wompi"
    Cuando el Organizador cancela el Evento
    Entonces el Pago de "Ana Pérez" se reembolsa por 25000 COP a través de la pasarela "epayco"
    Y el Pago de "Diego Torres" se reembolsa por 50000 COP a través de la pasarela "wompi"
    Y el 100 % de los Pagos en estado APROBADO del Evento pasan a estado REEMBOLSADO con su Reembolso registrado (0 pagos aprobados sin reembolso registrado)
    Y ambos Compradores reciben la notificación de cancelación y reembolso mediante el Servicio de mensajería configurado

  Escenario: Cancelación con reservas vigentes sin pago aprobado y pagos rechazados
    Dado un Organizador autenticado en el sistema
    Y un Evento "Recital de Guitarra" en estado PUBLICADO
    Y una Reserva en estado VIGENTE del Comprador "Sofía Castro" con un Pago en estado RECHAZADO por 30000 COP
    Cuando el Organizador cancela el Evento
    Entonces el estado del Evento cambia a CANCELADO
    Y la Reserva de "Sofía Castro" cambia a estado ANULADA
    Y el Pago en estado RECHAZADO permanece en estado RECHAZADO sin generar ningún Reembolso
    Y el Servicio de mensajería notifica a "Sofía Castro" la cancelación del Evento y la anulación de su Reserva

  Escenario: Rechazar cancelación de un evento que no está en estado PUBLICADO
    Dado un Organizador autenticado en el sistema
    Y un Evento en estado BORRADOR o en estado CANCELADO
    Cuando el Organizador intenta cancelar el Evento
    Entonces el sistema rechaza la operación indicando que solo se pueden cancelar eventos en estado PUBLICADO
    Y el Evento conserva su estado original sin modificar reservas ni pagos

  Escenario: Rechazar cancelación de un evento inexistente
    Dado un Organizador autenticado en el sistema
    Cuando el Organizador intenta cancelar un Evento que no existe en el sistema
    Entonces el sistema rechaza la operación indicando que el Evento no existe

  Escenario: Rechazar cancelación de un evento sin autenticación válida de Organizador (EAC-05)
    Dado un usuario sin sesión autenticada válida de Organizador
    Y un Evento "Festival de Danza" en estado PUBLICADO
    Cuando el usuario intenta cancelar el Evento
    Entonces el sistema rechaza el 100 % de los intentos por falta de autenticación válida de Organizador
    Y el Evento permanece en estado PUBLICADO sin alterar sus Reservas ni sus Pagos

  Escenario: Fallo momentáneo del servicio de mensajería no deshace la cancelación ni los reembolsos
    Dado un Organizador autenticado en el sistema
    Y un Evento "Noche de Jazz" en estado PUBLICADO con un Pago en estado APROBADO de 35000 COP
    Y el Servicio de mensajería presenta una falla temporal al enviar la notificación
    Cuando el Organizador cancela el Evento
    Entonces el Evento permanece en estado CANCELADO
    Y el Pago queda en estado REEMBOLSADO con su Reembolso registrado
    Y el fallo de envío de notificación queda registrado para trazabilidad sin revertir la cancelación

  Escenario: Rechazar cancelación de un evento cuya hora de inicio ya pasó según el Reloj
    Dado un Organizador autenticado en el sistema
    Y un Evento "Charla de Historia" en estado PUBLICADO cuya fecha y hora de inicio son anteriores o iguales a la hora actual del Reloj
    Cuando el Organizador intenta cancelar el Evento
    Entonces el sistema rechaza la operación indicando que no se puede cancelar un evento que ya inició
    Y el Evento permanece en estado PUBLICADO sin alterar sus Reservas ni sus Pagos

  Escenario: Fallo parcial de una pasarela al reembolsar continúa con los demás reembolsos y registra trazabilidad
    Dado un Organizador autenticado en el sistema
    Y un Evento "Festival Acústico" en estado PUBLICADO con fecha futura respecto al Reloj del sistema
    Y un Pago en estado APROBADO de 25000 COP del Comprador "Ana Pérez" procesado por la pasarela "epayco" cuyo intento de reembolso falla en la pasarela externa
    Y un Pago en estado APROBADO de 50000 COP del Comprador "Diego Torres" procesado por la pasarela "wompi" cuyo intento de reembolso se completa exitosamente
    Cuando el Organizador cancela el Evento
    Entonces el Evento permanece en estado CANCELADO
    Y el Pago de "Diego Torres" cambia a estado REEMBOLSADO con su Reembolso exitoso registrado
    Y el intento fallido de Reembolso de "Ana Pérez" queda registrado en estado fallido para trazabilidad manteniendo el Pago en estado APROBADO
    Y ambos Compradores reciben la notificación correspondiente de cancelación y estado de su Reembolso
