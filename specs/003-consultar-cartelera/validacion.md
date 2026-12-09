# Validación — CU-03: Consultar cartelera y cupo disponible

> **Traza:** `CU-03`, `EAC-04`, `RT-04`, `RN-02`, `ADR-005`, `ADR-008`
> **Rama:** `feat/cu03-consultar-cartelera` (parte de `feat/cu02-publicar-evento`)
> **Revisa:** Juan Manuel (Gerente de calidad y proceso) y un gerente de desarrollo
> **Entorno de la prueba:** PostgreSQL 16 con datos demo; API con `CLOCK_MODE=controllable`; reservas y boletas de prueba insertadas directamente en la BD (CU-04 y CU-05 aún no están integrados en esta rama).

## 1. Validación funcional

| Escenario | Resultado | Evidencia verificable |
| :--- | :--- | :--- |
| Listar únicamente eventos publicados con cupo disponible real | Cumple | Evento PUBLICADO "Concierto Sinfónico CU03" con General de aforo 100, 10 boletas emitidas (reservas `CONFIRMADA` de 4 + 4 + 2) y una reserva `VIGENTE` de 4 que vence a las 10:10; eventos "Ensayo Privado" en BORRADOR y "Obra Cancelada" en CANCELADO. Con el reloj en `2026-12-15T10:00-05:00`, `GET /api/eventos` → `200`, incluye el concierto con General `cupoDisponible = 86` y no incluye el borrador ni el cancelado. `GET /api/eventos/:id` de un borrador → `404`. |
| Liberar cupo en la cartelera cuando una reserva vence tras 10 minutos | Cumple | "Teatro Cupo CU03", General de aforo 10, reserva `VIGENTE` de 4 creada a las 10:00 (vence 10:10). Reloj en 10:00 → cupo `6`; reloj en 10:11 → cupo `10`. La consulta compara `fecha_vencimiento > $2`, donde `$2` es `reloj.ahora()`. |
| Indicar venta cerrada cuando el evento alcanzó su hora de inicio | Cumple | Evento con inicio `2026-12-20T19:00-05:00`: reloj en 18:59 → `ventaAbierta = true`; reloj en 19:00 → `ventaAbierta = false`. En la web, con el reloj controlable fijado en 19:00, la tarjeta muestra "Venta cerrada: el evento ya comenzó.". |
| Tiempo de respuesta de la cartelera bajo carga normal (`EAC-04`) | Cumple | 22 eventos publicados (16 de carga con 2 localidades cada uno). 30 clientes concurrentes, 20 solicitudes cada uno, a `GET /api/eventos` (600 solicitudes): p50 = 37,1 ms, **p95 = 71,7 ms**, máximo = 111,9 ms. La meta es menos de 2 s en el 95 %. Medido en la máquina de desarrollo, con API y BD locales. |

## 2. Validación arquitectónica

| Verificación | Resultado | Evidencia |
| :--- | :--- | :--- |
| Regla de dependencia (`ADR-001`) | Cumple | `npx depcruise hexagono adaptadores configuracion main.ts --config .dependency-cruiser.cjs` → `no dependency violations found (39 modules, 83 dependencies cruised)`. |
| Núcleo sin infraestructura ni reloj directo | Cumple | `grep -rn "adaptadores\|express\|pg\|epayco\|resend\|new Date\|Date\.now" src/backend/hexagono/` → sin resultados. |
| Sin `NOW()` en SQL (`ADR-008`) | Cumple | `RepositorioEventosPG.listarCarteleraPublicada(ahora)` recibe `ahora` desde `ServicioConsultarCartelera` (`reloj.ahora()`); el archivo no contiene `NOW()` en ninguna consulta. |
| Cálculo de cupo (`RN-b`) | Cumple | Cupo = aforo − boletas emitidas − boletas de reservas `VIGENTE` con `fecha_vencimiento > ahora`, en una sola consulta agregada con `LEFT JOIN`. Las reservas `CONFIRMADA` no se cuentan dos veces: sus boletas ya están en `boletas`. |
| Ruta pública | Cumple | `/api/eventos` no usa `requiereOrganizador`; el comprador consulta sin registrarse. |
| Un commit por tarea | Cumple | `git log`: `T-01` a `T-05` (CU-03), cada uno con su casilla en `tasks.md`. |

## 3. Hallazgos

1. **Compilación intermedia.** El commit de `T-01` agrega `listarCarteleraPublicada` al puerto y `RepositorioEventosPG` la implementa en `T-03`; entre esos dos commits `npm run typecheck` falla. Es consecuencia del orden de `tasks.md` (puertos → caso de uso → adaptador). El PR completo compila.
2. **Eventos que ya empezaron.** Siguen en la cartelera con `ventaAbierta = false`, como pide el escenario 3. Ocultarlos después de terminar no está en la spec.
3. **Prueba con datos reales de CU-04 y CU-05.** Las reservas y boletas de esta validación se insertaron a mano. Cuando se integren las ramas de reserva y pago, conviene repetir el escenario 1 con una reserva y un pago hechos desde la aplicación.
