# Plan técnico — CU-04: Reservar boletas con cálculo de tarifa SIA

> **Traza:** `CU-04`, `EAC-02`, `EAC-04`, `RT-01`, `RT-03`, `RT-04`, `RN-02`, `ADR-001`, `ADR-002`, `ADR-003`, `ADR-004`, `ADR-005`, `ADR-008`, `ADR-009`  
> **Revisión requerida:** Alejandro y Milton (Gerentes de desarrollo)

## 1. Decisiones arquitectónicas que aplican
- **`ADR-001` (Propuesto):** Todas las reglas de negocio (tope 4 boletas/evento, rango 1..4, vencimiento 10 min, tarifa SIA 50 %/30 %/0 % en máx. 1 boleta/evento, cierre por hora de inicio) viven en `hexagono/dominio/` y `hexagono/aplicacion/`.
- **`ADR-005` (Propuesto):** Bloqueo pesimista `SELECT ... FOR UPDATE` sobre la fila de `localidades` dentro de transacción PostgreSQL para garantizar `EAC-02` (0 sobreventas).
- **`ADR-008` (Aceptado):** `fechaCreacion = reloj.ahora()` y `fechaVencimiento = ahora + 10 min`; verificación de cierre de venta `ahora >= evento.fechaHoraInicio`.
- **`ADR-009` (Aceptado):** Comprador sin contraseña y consulta de rol académico a través del puerto `ConsultaSIA` (`AdaptadorSIASimulado`).

## 2. Componentes por capa (según `docs/vistas/03-desarrollo.md`)

| Capa | Archivo planeado | Responsabilidad |
| :--- | :--- | :--- |
| `hexagono/dominio/` | `src/backend/hexagono/dominio/comprador.ts` | Entidad `Comprador` (`documento`, `correo`, `celular`, `TipoPublico`) y validación de datos sin contraseña. |
| `hexagono/dominio/` | `src/backend/hexagono/dominio/politica-tarifa.ts` | `PoliticaTarifa`: calcula descuento (50 % estudiante o ambos, 30 % egresado, 0 % público general) sobre máximo 1 boleta si el comprador aún no usó su beneficio en el evento. |
| `hexagono/dominio/` | `src/backend/hexagono/dominio/reserva.ts` | Entidad `Reserva`, `EstadoReserva` (`VIGENTE`, `CONFIRMADA`, `VENCIDA`, `ANULADA`), invariantes 1..4 boletas y vencimiento de 10 minutos. |
| `hexagono/puertos/entrada/` | `src/backend/hexagono/puertos/entrada/reservar-boletas.ts` | Interfaz `ReservarBoletas` + DTOs `SolicitudReserva` y `ResultadoReserva`. |
| `hexagono/puertos/salida/` | `src/backend/hexagono/puertos/salida/repositorio-reservas.ts` y `consulta-sia.ts` | `RepositorioReservas` (con soporte de unidad de trabajo / bloqueo por localidad) y `ConsultaSIA`. |
| `hexagono/aplicacion/` | `src/backend/hexagono/aplicacion/servicio-reservar-boletas.ts` | Implementa `ReservarBoletas` dentro de `ModuloReservas`. |
| `adaptadores/salida/persistencia/` | `src/backend/adaptadores/salida/persistencia/repositorio-reservas-pg.ts` | Ejecuta transacción PostgreSQL con `SELECT ... FOR UPDATE` sobre la localidad, calcula cupo real usando `ahora` y verifica boletas acumuladas del documento en el evento. |
| `adaptadores/salida/sia/` | `src/backend/adaptadores/salida/sia/adaptador-sia-simulado.ts` | Implementa `ConsultaSIA` consultando estudiantes y egresados cargados por `ScriptDatosDemo` (`IT-03`). |
| `adaptadores/entrada/http/` | `src/backend/adaptadores/entrada/http/rutas-publicas-reservas.ts` | Expone `POST /api/reservas` (sin contraseña) traduciendo errores de dominio a `400`/`409`/`422`. |
| `src/frontend/` | `src/frontend/src/paginas/comprador/FormularioReserva.tsx` | Pantalla para ingresar documento, correo, celular, elegir localidad/cantidad (1–4) y ver el resumen de descuento SIA y cuenta regresiva de 10 minutos. |

## 3. Flujo de ejecución
1. `AdaptadorHttp` recibe `POST /api/reservas` con `{ eventoId, localidadId, cantidad, documento, correo, celular }`.
2. `ServicioReservarBoletas` obtiene `ahora = reloj.ahora()` y consulta el `TipoPublico` en `ConsultaSIA.consultarPorDocumento(documento)` (fuera de la transacción de BD para mantener bloqueos cortos, según mitigación de `ADR-005`).
3. Dentro de la transacción atómica sobre `localidadId` (`SELECT ... FOR UPDATE`):
   - Verifica que el `Evento` esté `PUBLICADO` y `ahora < evento.fechaHoraInicio`.
   - Cuenta boletas pagadas + reservas vigentes (`fecha_vencimiento > ahora`) de la localidad y verifica `cupoDisponible >= cantidad` (`EAC-02`).
   - Cuenta boletas pagadas + reservas vigentes del `documento` en ese `eventoId` y valida `acumuladas + cantidad <= 4`, además de si ya utilizó su boleta con descuento en ese evento (`S-02`).
   - Invoca `PoliticaTarifa.calcular(...)`, instancia `Reserva` (`fechaVencimiento = ahora + 10 min`) y persiste.
4. Retorna `ResultadoReserva` con ID, desglose de tarifa/descuento y hora límite.

## 4. Cobertura de escenarios (`spec.md`)

| Escenario | Componentes que lo cubren |
| :--- | :--- |
| Reserva exitosa estudiante (50 % en 1 boleta) | `PoliticaTarifa`, `Reserva`, `ServicioReservarBoletas`, `AdaptadorSIASimulado`, `RepositorioReservasPG` |
| Egresado (30 %) y estudiante+egresado (50 %) | `PoliticaTarifa`, `AdaptadorSIASimulado` |
| Público general y no duplicación de descuento en 2da reserva | `PoliticaTarifa`, `RepositorioReservasPG` (`yaUsoDescuentoEnEvento`), `ServicioReservarBoletas` |
| Tope de 4 boletas por evento | `ServicioReservarBoletas`, `RepositorioReservasPG` |
| Rango 1..4 y cierre a hora de inicio | `Reserva`, `Evento`, puerto `Reloj` |
| Cero sobreventas concurrentes (`EAC-02`) | `RepositorioReservasPG` (`BEGIN` + `SELECT ... FOR UPDATE` + `COMMIT`) |
| Desempeño < 2 s (`EAC-04`) | Consulta SIA fuera del lock + transacción SQL indexada |

## 5. Fuera de alcance (MVP)
- Pago electrónico (`CU-05`), confirmación tardía (`CU-06`) y cancelación voluntaria de reserva por el comprador.
