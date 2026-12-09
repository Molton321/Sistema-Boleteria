# Tareas — CU-02: Publicar evento en cartelera

> **Orden:** de adentro hacia afuera. 1 sesión = 1 tarea = 1 commit con ID `T-XX`. Total estimado: `1.5 h` (1 sub-issue <= 4 h).

- [x] **T-01:** Agregar método `publicar(ahora: Date)` e invariantes de transición en entidad `Evento` (`0.25 h`)
  - **Archivos:** `src/backend/hexagono/dominio/evento.ts`
  - **Escenarios:** Todos los escenarios de `CU-02`
  - **Depende de:** `CU-01` (`T-02`)

- [x] **T-02:** Definir puerto de entrada `PublicarEvento` (`0.25 h`)
  - **Archivos:** `src/backend/hexagono/puertos/entrada/publicar-evento.ts`
  - **Escenarios:** Todos los escenarios de `CU-02`
  - **Depende de:** `T-01`

- [ ] **T-03:** Implementar caso de uso `ServicioPublicarEvento` inyectando `RepositorioEventos` y `Reloj` (`0.25 h`)
  - **Archivos:** `src/backend/hexagono/aplicacion/servicio-publicar-evento.ts`
  - **Escenarios:** Publicación exitosa, evento ya publicado/cancelado, hora de inicio pasada
  - **Depende de:** `T-02`, `IT-02`

- [ ] **T-04:** Agregar endpoint `POST /api/organizador/eventos/:id/publicar` y botón de publicación en `GestionEventos.tsx` (`0.5 h`)
  - **Archivos:** `src/backend/adaptadores/entrada/http/rutas-organizador-eventos.ts`, `src/backend/main.ts`, `src/frontend/src/paginas/organizador/GestionEventos.tsx`
  - **Escenarios:** Todos los escenarios de `CU-02`
  - **Depende de:** `T-03`

- [ ] **T-05:** Validar escenario por escenario (incluyendo `RelojControlable`) y generar `validacion.md` (`0.25 h`)
  - **Archivos:** `specs/002-publicar-evento/validacion.md`
  - **Escenarios:** Todos los escenarios de `CU-02` + regla de dependencia
  - **Depende de:** `T-04`
