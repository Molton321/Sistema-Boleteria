# Tareas — CU-03: Consultar cartelera y cupo disponible

> **Orden:** de adentro hacia afuera. 1 sesión = 1 tarea = 1 commit con ID `T-XX`. Total estimado: `2.0 h`.

- [x] **T-01:** Definir puerto de entrada `ConsultarCartelera` y ampliar `RepositorioEventos` con `listarCarteleraPublicada(ahora)` (`0.25 h`)
  - **Archivos:** `src/backend/hexagono/puertos/entrada/consultar-cartelera.ts`, `src/backend/hexagono/puertos/salida/repositorio-eventos.ts`
  - **Escenarios:** Todos los escenarios de `CU-03`
  - **Depende de:** `CU-01` (`T-03`)

- [x] **T-02:** Implementar caso de uso `ServicioConsultarCartelera` usando el puerto `Reloj` (`0.25 h`)
  - **Archivos:** `src/backend/hexagono/aplicacion/servicio-consultar-cartelera.ts`
  - **Escenarios:** Eventos publicados, liberación de cupo por vencimiento, venta cerrada
  - **Depende de:** `T-01`, `IT-02`

- [x] **T-03:** Implementar consulta agregada de cartelera en `RepositorioEventosPG` recibiendo `ahora` sin usar `NOW()` (`0.5 h`)
  - **Archivos:** `src/backend/adaptadores/salida/persistencia/repositorio-eventos-pg.ts`
  - **Escenarios:** Cupo disponible exacto, vencimiento de reservas, desempeño `EAC-04`
  - **Depende de:** `T-01`

- [x] **T-04:** Exponer `GET /api/eventos` y `GET /api/eventos/:id` en `rutas-publicas-cartelera.ts` y conectar en `main.ts` (`0.25 h`)
  - **Archivos:** `src/backend/adaptadores/entrada/http/rutas-publicas-cartelera.ts`, `src/backend/main.ts`
  - **Escenarios:** Todos los escenarios de `CU-03`
  - **Depende de:** `T-02`, `T-03`

- [x] **T-05:** Implementar pantalla `CarteleraEventos.tsx` en el frontend (`0.5 h`)
  - **Archivos:** `src/frontend/src/paginas/comprador/CarteleraEventos.tsx`
  - **Escenarios:** Visualización de eventos publicados, localidades, cupos y venta cerrada
  - **Depende de:** `T-04`

- [ ] **T-06:** Validar escenario por escenario (incluyendo `RelojControlable` y `EAC-04`) y generar `validacion.md` (`0.25 h`)
  - **Archivos:** `specs/003-consultar-cartelera/validacion.md`
  - **Escenarios:** Todos los escenarios de `CU-03` + regla de dependencia
  - **Depende de:** `T-05`
