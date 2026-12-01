# language: es
# Traza: CU-04, EAC-02, EAC-04, RT-03, RT-04, RN-02, ADR-001, ADR-005, ADR-008, ADR-009

Característica: Reservar boletas con cálculo de tarifa SIA
  Como Comprador (estudiante, egresado o público general) sin contraseña
  quiero reservar entre 1 y 4 boletas de una sola localidad de un evento publicado
  para apartar mi cupo por 10 minutos con el descuento institucional que me corresponda.

  Escenario: Reserva exitosa para estudiante aplicando 50 % de descuento solo a una boleta
    Dado un Evento "Concierto Sinfónico" PUBLICADO con localidad "General" de aforo 50 y precio 20000 COP, antes de su hora de inicio según el Reloj
    Y un Comprador con documento "1001" registrado en el SIA como ESTUDIANTE, correo "ana@ucaldas.edu.co" y celular "3001112233" sin reservas previas para ese Evento
    Cuando solicita reservar 3 boletas en la localidad "General" a las 14:00
    Entonces se crea una Reserva en estado VIGENTE por 3 boletas con fecha de vencimiento a las 14:10
    Y se aplica un descuento del 50 % únicamente sobre 1 boleta (10000 COP de descuento) y precio pleno sobre las otras 2 boletas, para un valor total de 50000 COP
    Y el cupo disponible de la localidad "General" pasa a ser 47

  Escenario: Descuento de egresado (30 %) y prioridad del mayor descuento (50 %) cuando es estudiante y egresado
    Dado un Evento PUBLICADO con localidad "Preferencial" de precio 40000 COP
    Y un Comprador con documento "1002" registrado en el SIA solo como EGRESADO y un Comprador con documento "1003" registrado como ESTUDIANTE y EGRESADO
    Cuando el Comprador "1002" reserva 1 boleta y el Comprador "1003" reserva 2 boletas
    Entonces la reserva de "1002" tiene 30 % de descuento (valor total 28000 COP)
    Y la reserva de "1003" aplica el mayor descuento del 50 % solo a 1 boleta (valor total 60000 COP)

  Escenario: Comprador de público general paga precio completo y no se duplica descuento en segunda reserva del mismo evento
    Dado un Evento PUBLICADO con localidad "General" de precio 20000 COP
    Y un Comprador "1001" (ESTUDIANTE) que ya utilizó su descuento en una boleta pagada o reserva vigente para ese mismo Evento
    Y un Comprador "9001" que no aparece en el SIA (PUBLICO_GENERAL)
    Cuando "1001" reserva 1 boleta adicional y "9001" reserva 2 boletas
    Entonces la nueva reserva de "1001" se cobra a precio pleno (20000 COP, 0 COP de descuento)
    Y la reserva de "9001" se cobra a precio pleno (40000 COP, 0 COP de descuento)

  Escenario: Rechazar reserva si supera el tope de 4 boletas por evento por comprador
    Dado un Comprador con documento "1001" que ya tiene 2 boletas pagadas y 1 boleta en reserva vigente para el mismo Evento
    Cuando intenta reservar 2 boletas adicionales para cualquier localidad del mismo Evento
    Entonces el sistema rechaza la reserva indicando que se supera el máximo de 4 boletas por evento
    Y no descuenta cupo disponible

  Escenario: Rechazar reserva por fuera del rango de 1 a 4 boletas o después de la hora de inicio del evento
    Dado un Evento PUBLICADO cuya hora de inicio es "2026-12-20 19:00"
    Cuando un Comprador intenta reservar 0 o 5 boletas, o intenta reservar 1 boleta cuando el Reloj marca "2026-12-20 19:00" o más tarde
    Entonces el sistema rechaza la reserva
    Y no se crea ninguna Reserva en el sistema

  Escenario: Cero sobreventas ante reservas concurrentes sobre los últimos cupos (EAC-02)
    Dado un Evento PUBLICADO cuya localidad "VIP" tiene únicamente 4 cupos disponibles
    Cuando 20 Compradores distintos solicitan simultáneamente reservar boletas en la localidad "VIP"
    Entonces el sistema serializa el descuento de cupo y acepta únicamente las reservas cuya suma sea menor o igual a 4
    Y el cupo disponible resultante en base de datos es mayor o igual a 0 (0 sobreventas en el 100 % de los casos)

  Escenario: Tiempo de respuesta de creación de reserva con consulta SIA (EAC-04)
    Dado el sistema operando con hasta 30 usuarios concurrentes
    Cuando un Comprador crea una Reserva válida consultando su documento en el SIA
    Entonces recibe la confirmación de la Reserva y su valor total en menos de 2 segundos en el 95 % de las solicitudes
