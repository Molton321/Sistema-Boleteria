# language: es
# Traza: CU-01, RN-02, EAC-05, ADR-001, ADR-005, ADR-009

Característica: Gestionar evento y localidades en borrador
  Como Organizador autenticado
  quiero registrar eventos culturales en estado borrador y definir o editar sus localidades
  para configurar correctamente el aforo y precio en pesos colombianos antes de publicarlos en cartelera.

  Antecedentes:
    Dado un Organizador autenticado en el sistema

  Escenario: Crear evento en estado borrador con sus localidades
    Dado que el Organizador proporciona nombre "Concierto Sinfónico", fecha "2026-12-20", hora de inicio "19:00", lugar "Teatro 8 de Junio"
    Y define las localidades "General" con aforo 100 y precio 20000 COP y "Preferencial" con aforo 40 y precio 40000 COP
    Cuando registra el Evento
    Entonces el Evento queda guardado en estado BORRADOR con sus 2 localidades
    Y el Evento todavía no aparece en la cartelera pública de compradores

  Escenario: Modificar localidades mientras el evento permanece en borrador
    Dado un Evento existente en estado BORRADOR con la localidad "General" de aforo 100 y precio 20000 COP
    Cuando el Organizador agrega la localidad "VIP" con aforo 20 y precio 60000 COP y ajusta el precio de "General" a 25000 COP
    Entonces el Evento conserva el estado BORRADOR con las localidades actualizadas

  Escenario: Rechazar creación de evento sin localidades o con valores inválidos
    Dado que el Organizador intenta registrar un Evento sin localidades o con una localidad de aforo 0 o precio negativo
    Cuando solicita guardar el Evento
    Entonces el sistema rechaza la operación indicando la regla incumplida
    Y no persiste el Evento

  Escenario: Impedir modificación de localidades cuando el evento ya está publicado
    Dado un Evento existente en estado PUBLICADO con la localidad "General" de aforo 100 y precio 20000 COP
    Cuando el Organizador intenta agregar, eliminar o cambiar el aforo o precio de sus localidades
    Entonces el sistema rechaza la modificación indicando que las localidades de un evento publicado no se pueden modificar
    Y las localidades del Evento permanecen intactas
