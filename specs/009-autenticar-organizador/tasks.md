# Tareas — CU-09: Autenticar organizador

> **Orden:** de adentro hacia afuera (`dominio` → `puertos` → `aplicacion` → `adaptadores` → `frontend` → `validacion`).  
> **Regla:** 1 sesión = 1 tarea = 1 commit con ID `T-XX`. Total estimado: `2.0 h` (1 sub-issue <= 4 h).

- [x] **T-01:** Crear entidad `Organizador` y errores de autenticación en el dominio (`0.25 h`)
  - **Archivos:** `src/backend/hexagono/dominio/organizador.ts`, `src/backend/hexagono/dominio/errores-dominio.ts`
  - **Escenarios:** Todos los escenarios de `CU-09`
  - **Depende de:** `IT-01`

- [x] **T-02:** Definir puerto de entrada `AutenticarOrganizador` y puertos de salida `RepositorioOrganizadores` y `ServicioAutenticacion` (`0.25 h`)
  - **Archivos:** `src/backend/hexagono/puertos/entrada/autenticar-organizador.ts`, `src/backend/hexagono/puertos/salida/repositorio-organizadores.ts`, `src/backend/hexagono/puertos/salida/servicio-autenticacion.ts`
  - **Escenarios:** Todos los escenarios de `CU-09`
  - **Depende de:** `T-01`

- [x] **T-03:** Implementar caso de uso `ServicioAutenticarOrganizador` (`0.25 h`)
  - **Archivos:** `src/backend/hexagono/aplicacion/servicio-autenticar-organizador.ts`
  - **Escenarios:** Inicio exitoso, contraseña incorrecta, correo no registrado
  - **Depende de:** `T-02`

- [x] **T-04:** Implementar `RepositorioOrganizadoresPG` y `AdaptadorJWT` (`0.5 h`)
  - **Archivos:** `src/backend/adaptadores/salida/persistencia/repositorio-organizadores-pg.ts`, `src/backend/adaptadores/salida/seguridad/adaptador-jwt.ts`
  - **Escenarios:** Inicio exitoso, rechazo credenciales, bloqueo `EAC-05`
  - **Depende de:** `T-02`, `IT-01`

- [x] **T-05:** Implementar `rutas-autenticacion.ts`, `middleware-autenticacion.ts` y conexión en `main.ts` (`0.25 h`)
  - **Archivos:** `src/backend/adaptadores/entrada/http/rutas-autenticacion.ts`, `src/backend/adaptadores/entrada/http/middleware-autenticacion.ts`, `src/backend/main.ts`
  - **Escenarios:** Inicio exitoso, bloqueo de operaciones administrativas (`EAC-05`)
  - **Depende de:** `T-03`, `T-04`

- [x] **T-06:** Implementar pantalla `LoginOrganizador.tsx` en el frontend (`0.25 h`)
  - **Archivos:** `src/frontend/src/paginas/organizador/LoginOrganizador.tsx`
  - **Escenarios:** Inicio exitoso y rechazo de credenciales desde la interfaz web
  - **Depende de:** `T-05`

- [x] **T-07:** Validar escenario por escenario y generar `validacion.md` (`0.25 h`)
  - **Archivos:** `specs/009-autenticar-organizador/validacion.md`
  - **Escenarios:** Todos los escenarios de `CU-09` + verificación de regla de dependencia
  - **Depende de:** `T-06`
