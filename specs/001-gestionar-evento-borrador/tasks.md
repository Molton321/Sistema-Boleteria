# Tareas — CU-01: Gestionar evento y localidades en borrador

> **Orden:** de adentro hacia afuera. 1 sesión = 1 tarea = 1 commit con ID `T-XX`. Total estimado: `3.0 h` (1 sub-issue <= 4 h).

- [x] **T-01:** Crear entidad `Localidad` con validaciones de nombre, aforo > 0 y precio entero en COP (`0.25 h`)
  - **Archivos:** `src/backend/hexagono/dominio/localidad.ts`
  - **Escenarios:** Crear evento en borrador, rechazar valores inválidos
  - **Depende de:** `IT-01`

- [x] **T-02:** Crear entidad `Evento` y `EstadoEvento` con invariante de localidades inmutables tras publicar (`0.5 h`)
  - **Archivos:** `src/backend/hexagono/dominio/evento.ts`
  - **Escenarios:** Todos los escenarios de `CU-01`
  - **Depende de:** `T-01`

- [ ] **T-03:** Definir puerto de entrada `GestionarEventoBorrador` y puerto de salida `RepositorioEventos` (`0.25 h`)
  - **Archivos:** `src/backend/hexagono/puertos/entrada/gestionar-evento-borrador.ts`, `src/backend/hexagono/puertos/salida/repositorio-eventos.ts`
  - **Escenarios:** Todos los escenarios de `CU-01`
  - **Depende de:** `T-02`

- [ ] **T-04:** Implementar caso de uso `ServicioGestionarEventoBorrador` (`0.25 h`)
  - **Archivos:** `src/backend/hexagono/aplicacion/servicio-gestionar-evento-borrador.ts`
  - **Escenarios:** Crear borrador, modificar borrador, rechazar evento publicado
  - **Depende de:** `T-03`

- [ ] **T-05:** Implementar `RepositorioEventosPG` para guardar, actualizar y listar eventos y localidades (`0.5 h`)
  - **Archivos:** `src/backend/adaptadores/salida/persistencia/repositorio-eventos-pg.ts`
  - **Escenarios:** Crear borrador, modificar borrador
  - **Depende de:** `T-03`, `IT-01`

- [ ] **T-06:** Exponer rutas HTTP en `rutas-organizador-eventos.ts` (protegidas con JWT) y conectar en `main.ts` (`0.5 h`)
  - **Archivos:** `src/backend/adaptadores/entrada/http/rutas-organizador-eventos.ts`, `src/backend/main.ts`
  - **Escenarios:** Todos los escenarios de `CU-01`
  - **Depende de:** `T-04`, `T-05`, `CU-09`

- [ ] **T-07:** Implementar pantalla `GestionEventos.tsx` en el frontend (`0.5 h`)
  - **Archivos:** `src/frontend/src/paginas/organizador/GestionEventos.tsx`
  - **Escenarios:** Crear y editar borradores y localidades desde la web
  - **Depende de:** `T-06`

- [ ] **T-08:** Validar escenario por escenario y generar `validacion.md` (`0.25 h`)
  - **Archivos:** `specs/001-gestionar-evento-borrador/validacion.md`
  - **Escenarios:** Todos los escenarios de `CU-01` + regla de dependencia
  - **Depende de:** `T-07`
