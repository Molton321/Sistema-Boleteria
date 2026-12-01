# language: es
# Traza: CU-03, EAC-04, RT-04, RN-02, ADR-005, ADR-008

Característica: Consultar cartelera y cupo disponible
  Como Comprador (estudiante, egresado o público general)
  quiero consultar la cartelera de eventos culturales publicados con sus localidades, precios y cupos disponibles
  para elegir a qué evento asistir antes de realizar una reserva sin necesidad de registrarme.

  Escenario: Listar únicamente eventos publicados con cupo disponible real
    Dado que existen un Evento "Concierto Sinfónico" en estado PUBLICADO con localidad "General" de aforo 100, 10 boletas pagadas y 4 boletas en reservas vigentes según el Reloj
    Y existen un Evento "Ensayo Privado" en estado BORRADOR y un Evento "Obra Cancelada" en estado CANCELADO
    Cuando un Comprador consulta la cartelera
    Entonces el sistema muestra únicamente el Evento "Concierto Sinfónico"
    Y muestra la localidad "General" con cupo disponible igual a 86

  Escenario: Liberar cupo en la cartelera cuando una reserva vence tras 10 minutos
    Dado un Evento PUBLICADO con localidad "General" de aforo 10 y una Reserva vigente de 4 boletas creada a las 10:00
    Cuando el Reloj avanza a las 10:11 y un Comprador consulta la cartelera
    Entonces el cupo disponible mostrado para la localidad "General" vuelve a ser 10

  Escenario: Indicar venta cerrada cuando el evento alcanzó su hora de inicio
    Dado un Evento PUBLICADO cuya hora de inicio es "2026-12-20 19:00"
    Cuando el Reloj marca "2026-12-20 19:00" o una hora posterior y un Comprador consulta la cartelera
    Entonces el sistema indica que la venta para ese Evento está cerrada

  Escenario: Tiempo de respuesta de la cartelera bajo carga normal (EAC-04)
    Dado el sistema con al menos 20 eventos publicados y hasta 30 usuarios concurrentes
    Cuando un Comprador consulta la cartelera
    Entonces recibe la lista de eventos y sus cupos disponibles en menos de 2 segundos en el 95 % de las solicitudes
