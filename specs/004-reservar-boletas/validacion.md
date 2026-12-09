# Validación — CU-04: Reservar boletas con cálculo de tarifa SIA

> **Traza:** `CU-04`, `EAC-02`, `EAC-04`, `RT-01`, `RT-03`, `RT-04`, `RN-02`, `ADR-001`, `ADR-005`, `ADR-008`, `ADR-009`  
> **Ramas:** `feat/cu04-dominio-reservas` (`SUB-08`, PR `#31`) y `feat/cu04-adaptadores-reservas` (`SUB-09`)  
> **Revisa:** Juan Manuel (Gerente de calidad y proceso) y Alejandro (Gerente de desarrollo)  
> **Entorno de la prueba:** PostgreSQL 16 con `npm run migrate` y `npm run seed`; API ejecutada con `CLOCK_MODE=controllable` (`npx tsx main.ts`); frontend compilado con `npm run build` (`vite build`).

## 1. Validación funcional (escenario por escenario de `spec.md`)

| Escenario | Resultado | Evidencia verificable |
| :--- | :--- | :--- |
| Reserva exitosa para estudiante aplicando 50 % de descuento solo a una boleta | Cumple | Con reloj fijado en `2026-12-10T19:00:00.000Z`, `POST /api/reservas` para `Concierto` / `General` ($20.000 COP, aforo 50), documento `1001001001` (`ESTUDIANTE` en SIA) y `cantidad = 3` → `201`: `estado = VIGENTE`, `tipoPublico = ESTUDIANTE`, `descuentoAplicadoCop = 10000`, `usoDescuentoSia = true`, `valorTotalCop = 50000`, `fechaVencimiento = 2026-12-10T19:10:00.000Z` (+10 min exactos) y `cupoDisponibleRestante = 47`. |
| Descuento de egresado (30 %) y prioridad del mayor descuento (50 %) cuando es estudiante y egresado | Cumple | En `Concierto` / `Preferencial` ($40.000 COP): documento `1002002002` (`EGRESADO`, 1 boleta) → `201`, `descuentoAplicadoCop = 12000`, `valorTotalCop = 28000`; documento `1003003003` (`ESTUDIANTE + EGRESADO`, 2 boletas) → `201`, `tipoPublico = ESTUDIANTE`, `descuentoAplicadoCop = 20000` (50 % solo en 1 boleta), `valorTotalCop = 60000`. |
| Comprador de público general paga precio completo y no se duplica descuento en segunda reserva del mismo evento | Cumple | Segunda reserva de `1001001001` (1 boleta adicional en `General`) → `201`, `descuentoAplicadoCop = 0`, `usoDescuentoSia = false`, `valorTotalCop = 20000`, `cupoDisponibleRestante = 46`. Reserva de `1004004004` (`PUBLICO_GENERAL`, 2 boletas) → `201`, `descuentoAplicadoCop = 0`, `valorTotalCop = 40000`, `cupoDisponibleRestante = 44`. |
| Rechazar reserva si supera el tope de 4 boletas por evento por comprador | Cumple | `1001001001` (con 3 + 1 = 4 boletas vigentes en `Concierto`) intenta reservar 1 boleta en `Preferencial` → `409 CONFLICTO` (`"Se supera el máximo de 4 boletas por evento para este comprador."`), sin descontar cupo. |
| Rechazar reserva por fuera del rango de 1 a 4 boletas, evento no publicado o después de la hora de inicio | Cumple | `cantidad = 0` → `400 VALIDACION`; `cantidad = 5` → `400 VALIDACION`; evento en estado `BORRADOR` → `422 REGLA_NEGOCIO`. Al adelantar el `RelojControlable` 11 min (`POST /api/reloj/adelantar { minutos: 11 }`), las reservas previas vencen y liberan el cupo (`cupoDisponibleRestante = 49` al volver a reservar 1). Al fijar el reloj a la hora exacta de inicio (`2026-12-18T19:00:00-05:00`) → `422 REGLA_NEGOCIO` (`"La venta de boletas está cerrada porque el evento ya alcanzó su hora de inicio."`). |
| Cero sobreventas ante reservas concurrentes sobre los últimos cupos (`EAC-02`) | Cumple | 20 solicitudes simultáneas (`Promise.all`) de 20 compradores distintos por 1 boleta sobre `Obra de Teatro: Voces del Campus` / `Platea Única` (aforo 4) → exactamente **4 aceptadas (`201`)**, **16 rechazadas (`409 CONFLICTO`)**, **0 errores inesperados**. Verificación directa en PostgreSQL: `SUM(cantidad) = 4`, `cupo_disponible = 0` (**0 sobreventas** gracias a `SELECT ... FOR UPDATE OF l` en `RepositorioReservasPG`). |
| Tiempo de respuesta de creación de reserva con consulta SIA (`EAC-04`) | Cumple | En la corrida concurrente de 20 solicitudes simultáneas con consulta SIA y bloqueo por fila: **p95 = 162.6 ms** (máximo 166.2 ms; solicitud individual 19.0 ms), muy por debajo del umbral de **2000 ms**. |

## 2. Validación arquitectónica

| Verificación | Resultado | Evidencia |
| :--- | :--- | :--- |
| Regla de dependencia (`ADR-001`) | Cumple | `npm run arch:check` (`dependency-cruiser`) → `✔ no dependency violations found (26 modules, 57 dependencies cruised)`. |
| Núcleo sin infraestructura | Cumple | `grep -rnE "adaptadores\|express\|pg\|epayco\|resend" src/backend/hexagono/` → sin resultados. |
| Reloj solo por puerto (`ADR-008`) | Cumple | `grep -rnE "new Date\([[:space:]]*\)\|Date\.now" src/backend/hexagono/` → sin resultados. En `RepositorioReservasPG`, todas las consultas SQL reciben `ahora` como parámetro (`$2`/`$3`), sin usar `NOW()`. |
| Concurrencia ACID (`ADR-005`) | Cumple | `RepositorioReservasPG.ejecutarConBloqueoDeLocalidad` abre transacción (`BEGIN` / `COMMIT` / `ROLLBACK`) con `SELECT ... FOR UPDATE OF l` sobre `localidades`, manteniendo la consulta SIA fuera del bloqueo SQL. |
| Interfaz web (`RT-05`) | Cumple | `FormularioReserva.tsx` expuesta en `/reservar`, sin contraseña, mostrando tipo de público SIA, descuento aplicado, total en COP, vencimiento de 10 min y enlace al flujo de pago. `npm run typecheck` y `npm run build` en `src/frontend` exitosos. |
| Trazabilidad SDD | Cumple | 1 commit por tarea (`T-01`–`T-05` en PR `#31`, `T-06`–`T-09` en `feat/cu04-adaptadores-reservas`), todas las casillas `[x]` marcadas en `specs/004-reservar-boletas/tasks.md`. |

## 3. Hallazgos y decisiones

1. **`servidor-http.ts` con `rutasAdicionales`:** se adoptó exactamente la misma interfaz `RutaRegistrada` / `rutasAdicionales` introducida en `CU-09` y `CU-05` para evitar conflictos al integrar los módulos en `main`.
2. **Descuento SIA tras vencimiento de reserva:** la verificación `yaUsoDescuentoEnEvento` en `RepositorioReservasPG` considera únicamente reservas `CONFIRMADA` o `VIGENTE` con `fecha_vencimiento > ahora`; si una reserva con descuento vence sin pagarse, el comprador recupera su derecho al beneficio de 1 boleta en ese evento.
