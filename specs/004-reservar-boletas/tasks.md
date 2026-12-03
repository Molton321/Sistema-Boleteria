# Tareas — CU-04: Reservar boletas con cálculo de tarifa SIA

> **Orden:** de adentro hacia afuera. 1 sesión = 1 tarea = 1 commit con ID `T-XX`. Total estimado: `5.0 h` (agrupado en 2 sub-issues <= 4 h en GitHub Projects).

- [x] **T-01:** Crear entidad `Comprador` y `TipoPublico` en el dominio (`0.5 h`)
  - **Archivos:** `src/backend/hexagono/dominio/comprador.ts`
  - **Escenarios:** Identificación sin contraseña, tipos de público SIA
  - **Depende de:** `IT-01`

- [ ] **T-02:** Crear `PoliticaTarifa` (50 % estudiante o ambos, 30 % egresado, 0 % público general, solo 1 boleta/evento) (`0.5 h`)
  - **Archivos:** `src/backend/hexagono/dominio/politica-tarifa.ts`
  - **Escenarios:** Descuento estudiante, egresado, ambos, público general y no duplicación en 2da reserva
  - **Depende de:** `T-01`

- [ ] **T-03:** Crear entidad `Reserva` y `EstadoReserva` con invariantes de 1..4 boletas y vencimiento de 10 minutos (`0.5 h`)
  - **Archivos:** `src/backend/hexagono/dominio/reserva.ts`
  - **Escenarios:** Reserva exitosa, rango 1..4, plazo 10 min
  - **Depende de:** `T-02`

- [ ] **T-04:** Definir puerto de entrada `ReservarBoletas` y puertos de salida `RepositorioReservas` y `ConsultaSIA` (`0.5 h`)
  - **Archivos:** `src/backend/hexagono/puertos/entrada/reservar-boletas.ts`, `src/backend/hexagono/puertos/salida/repositorio-reservas.ts`, `src/backend/hexagono/puertos/salida/consulta-sia.ts`
  - **Escenarios:** Todos los escenarios de `CU-04`
  - **Depende de:** `T-03`

- [ ] **T-05:** Implementar caso de uso `ServicioReservarBoletas` integrando `ConsultaSIA`, `Reloj`, `PoliticaTarifa` y tope de 4 boletas (`1.0 h`)
  - **Archivos:** `src/backend/hexagono/aplicacion/servicio-reservar-boletas.ts`
  - **Escenarios:** Todos los escenarios de negocio de `CU-04`
  - **Depende de:** `T-04`, `IT-02`

- [ ] **T-06:** Implementar `RepositorioReservasPG` con transacción `SELECT ... FOR UPDATE` para garantizar 0 sobreventas (`EAC-02`) (`0.75 h`)
  - **Archivos:** `src/backend/adaptadores/salida/persistencia/repositorio-reservas-pg.ts`
  - **Escenarios:** Cupo disponible, tope 4 boletas, no duplicar descuento, concurrencia `EAC-02` y desempeño `EAC-04`
  - **Depende de:** `T-04`, `IT-01`

- [ ] **T-07:** Implementar `rutas-publicas-reservas.ts`, conectar `AdaptadorSIASimulado` y `ServicioReservarBoletas` en `main.ts` (`0.5 h`)
  - **Archivos:** `src/backend/adaptadores/entrada/http/rutas-publicas-reservas.ts`, `src/backend/main.ts`
  - **Escenarios:** Todos los escenarios de `CU-04`
  - **Depende de:** `T-05`, `T-06`, `IT-03`

- [ ] **T-08:** Implementar pantalla `FormularioReserva.tsx` en el frontend (`0.5 h`)
  - **Archivos:** `src/frontend/src/paginas/comprador/FormularioReserva.tsx`
  - **Escenarios:** Flujo web completo de reserva sin contraseña mostrando descuento SIA y vencimiento
  - **Depende de:** `T-07`

- [ ] **T-09:** Validar escenario por escenario (incluyendo concurrencia `EAC-02` y `RelojControlable`) y generar `validacion.md` (`0.25 h`)
  - **Archivos:** `specs/004-reservar-boletas/validacion.md`
  - **Escenarios:** Todos los escenarios de `CU-04` + regla de dependencia
  - **Depende de:** `T-08`
