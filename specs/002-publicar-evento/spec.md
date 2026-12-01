# language: es
# Traza: CU-02, RN-02, RT-04, EAC-05, ADR-001, ADR-008, ADR-009

Característica: Publicar evento en cartelera
  Como Organizador autenticado
  quiero publicar un evento que se encuentra en estado borrador
  para que aparezca visible en la cartelera y los compradores puedan reservar boletas.

  Antecedentes:
    Dado un Organizador autenticado en el sistema

  Escenario: Publicación exitosa de un evento en borrador
    Dado un Evento "Obra de Teatro Universitaria" en estado BORRADOR con fecha futura respecto al Reloj del sistema y al menos una Localidad válida
    Cuando el Organizador publica el Evento
    Entonces el estado del Evento cambia a PUBLICADO
    Y el Evento queda visible en la cartelera de compradores
    Y sus localidades quedan bloqueadas contra cualquier modificación futura

  Escenario: Rechazar publicación de un evento que ya está publicado o cancelado
    Dado un Evento en estado PUBLICADO o CANCELADO
    Cuando el Organizador intenta publicarlo nuevamente
    Entonces el sistema rechaza la operación indicando que solo un evento en borrador puede publicarse

  Escenario: Rechazar publicación de un evento cuya hora de inicio ya pasó según el Reloj
    Dado un Evento en estado BORRADOR con fecha y hora de inicio anteriores o iguales a la hora actual del Reloj
    Cuando el Organizador intenta publicar el Evento
    Entonces el sistema rechaza la publicación indicando que la hora de inicio del evento ya pasó
    Y el Evento permanece en estado BORRADOR
