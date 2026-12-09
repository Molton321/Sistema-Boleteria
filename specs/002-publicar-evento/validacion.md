# Validación — CU-02: Publicar evento en cartelera

> **Traza:** `CU-02`, `RN-a`, `RN-j`, `EAC-05`, `ADR-001`, `ADR-005`, `ADR-008`
> **Rama:** `feat/cu02-publicar-evento` (parte de `feat/cu01-gestionar-evento`)
> **Revisa:** Juan Manuel (Gerente de calidad y proceso) y un gerente de desarrollo
> **Entorno de la prueba:** PostgreSQL 16 con datos demo; API con `CLOCK_MODE=controllable`; reloj fijado con `POST /api/reloj/fijar` en `2026-12-10T12:00:00-05:00`.

## 1. Validación funcional

| Escenario | Resultado | Evidencia verificable |
| :--- | :--- | :--- |
| Publicación exitosa de un evento en borrador | Cumple | Borrador "Obra de Teatro Universitaria" con inicio `2026-12-20T19:00-05:00` y localidad General (10, 15000). `POST /api/organizador/eventos/:id/publicar` → `200`, `estado = PUBLICADO`; en la BD `estado = 'PUBLICADO'`, que es lo que filtra la cartelera de CU-03. Después, `PUT` sobre sus localidades → `422 "Las localidades de un evento publicado no se pueden modificar."`. En la web, el botón "Publicar" muestra "quedó publicado en la cartelera" y la fila pasa a "Localidades bloqueadas". |
| Rechazar publicación de un evento que ya está publicado o cancelado | Cumple | Publicar de nuevo el mismo evento → `422 "Solo un evento en borrador puede publicarse."`. Con el evento en `CANCELADO` → mismo `422`. |
| Rechazar publicación de un evento cuya hora de inicio ya pasó según el Reloj | Cumple | Borrador "Charla Pasada" con inicio `2026-12-12T10:00-05:00`. Reloj fijado exactamente en esa hora → `422 "La hora de inicio del evento ya pasó; no se puede publicar."`. Reloj adelantado 30 min (`POST /api/reloj/adelantar`) → mismo `422`. En la BD el evento sigue en `BORRADOR`. |

**`EAC-05`:** `POST /api/organizador/eventos/:id/publicar` sin token → `401`.

## 2. Validación arquitectónica

| Verificación | Resultado | Evidencia |
| :--- | :--- | :--- |
| Regla de dependencia (`ADR-001`) | Cumple | `npx depcruise hexagono adaptadores configuracion main.ts --config .dependency-cruiser.cjs` → `no dependency violations found (36 modules, 76 dependencies cruised)`. |
| Núcleo sin infraestructura ni reloj directo | Cumple | `grep -rn "adaptadores\|express\|pg\|epayco\|resend\|new Date\|Date\.now" src/backend/hexagono/` → sin resultados. |
| El tiempo entra por el puerto `Reloj` (`ADR-008`) | Cumple | `ServicioPublicarEvento` llama `reloj.ahora()` y se lo pasa a `Evento.publicar(ahora)`. La prueba usa `RelojControlable` sin esperar a que pase el tiempo real. |
| Reglas en el dominio | Cumple | La transición `BORRADOR → PUBLICADO` y la comparación con la hora de inicio están en `Evento.publicar`. |
| Un commit por tarea | Cumple | `git log`: `T-01` a `T-04` (CU-02), cada uno con su casilla en `tasks.md`. |

## 3. Hallazgos

1. La regla "al menos una localidad" ya la garantiza `Evento` desde CU-01, así que `publicar` no la vuelve a revisar.
2. Esta rama parte de la de CU-01 y debe integrarse después de ella.
