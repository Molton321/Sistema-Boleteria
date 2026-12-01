# language: es
# Traza: CU-09, EAC-05, PA-02, RT-05, ADR-009

Característica: Autenticar organizador
  Como Organizador de eventos culturales de la universidad
  quiero iniciar sesión con mi correo y contraseña
  para administrar eventos y localidades de forma segura sin exponer estas acciones al público.

  Escenario: Inicio de sesión exitoso con credenciales válidas
    Dado un Organizador registrado con correo "organizador@ucaldas.edu.co" y contraseña válida
    Cuando solicita iniciar sesión con ese correo y su contraseña correcta
    Entonces el sistema autoriza su acceso como Organizador
    Y entrega una credencial de sesión válida asociada a ese Organizador

  Escenario: Rechazo por contraseña incorrecta
    Dado un Organizador registrado con correo "organizador@ucaldas.edu.co"
    Cuando solicita iniciar sesión con una contraseña incorrecta
    Entonces el sistema rechaza la autenticación
    Y no entrega ninguna credencial de sesión

  Escenario: Rechazo por correo no registrado
    Dado que no existe un Organizador con correo "desconocido@ucaldas.edu.co"
    Cuando solicita iniciar sesión con ese correo
    Entonces el sistema rechaza la autenticación con un mensaje genérico sin revelar si el correo existe

  Escenario: Bloqueo de operaciones administrativas sin credencial válida (EAC-05)
    Dado un usuario sin credencial de sesión de Organizador o con una credencial expirada o alterada
    Cuando intenta crear, modificar, publicar o cancelar un Evento
    Entonces el sistema rechaza el 100 % de los intentos como no autorizados
    Y no realiza ningún cambio sobre los eventos del sistema
