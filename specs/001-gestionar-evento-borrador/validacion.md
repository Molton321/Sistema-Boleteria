# Validación — CU-01: Gestionar evento y localidades en borrador

> **Traza:** `CU-01`, `RN-02`, `EAC-05`, `PA-03`, `ADR-001`, `ADR-005`, `ADR-009`
> **Rama:** `feat/cu01-gestionar-evento` (parte de `feat/cu09-autenticar-organizador`, porque usa el middleware JWT de CU-09)
> **Revisa:** Juan Manuel (Gerente de calidad y proceso) y un gerente de desarrollo
> **Entorno de la prueba:** PostgreSQL 16 con `npm run migrate` y `npm run seed`; API con `npx tsx main.ts`; frontend con `npm run dev`; sesión del organizador demo (`organizador@ucaldas.edu.co`).

## 1. Validación funcional

| Escenario | Resultado | Evidencia verificable |
| :--- | :--- | :--- |
| Crear evento en estado borrador con sus localidades | Cumple | `POST /api/organizador/eventos` con "Concierto Sinfónico", `2026-12-20T19:00:00-05:00`, "Teatro 8 de Junio", General (100, 20000) y Preferencial (40, 40000) → `201`, `estado = BORRADOR`, 2 localidades. En la BD el evento queda con `estado = 'BORRADOR'`, así que no entra en la cartelera (CU-03 solo lista `PUBLICADO`). En la web, el evento aparece en "Mis eventos" como BORRADOR. |
| Modificar localidades mientras el evento permanece en borrador | Cumple | `PUT /api/organizador/eventos/:id` con General a 25000 y nueva localidad VIP (20, 60000) → `200`, `estado = BORRADOR`; General conserva su mismo `id` y VIP se agrega. En la web, "Editar" → cambiar precio → "Borrador actualizado." y la tabla muestra `General: 100 · $ 25.000` y `VIP: 20 · $ 60.000`. |
| Rechazar creación de evento sin localidades o con valores inválidos | Cumple | Sin localidades → `400 "El evento debe tener al menos una localidad."`; aforo 0 → `400 "El aforo de la localidad "X" debe ser un entero mayor que cero."`; precio −1 → `400 "El precio de la localidad "X" debe ser un entero en COP mayor o igual a cero."`. Conteo de `eventos` antes y después: 5 y 5 (no se persistió nada). En la web, el mensaje aparece en rojo bajo el formulario. |
| Impedir modificación de localidades cuando el evento ya está publicado | Cumple | `PUT` sobre "Concierto Orquesta Sinfónica Universitaria" (PUBLICADO, sembrado por el script demo) con aforo 999 → `422 "Las localidades de un evento publicado no se pueden modificar."`. Localidades en la BD antes y después: `General:50:20000, Preferencial:10:40000` en ambos casos. En la web, los publicados muestran "Localidades bloqueadas" en lugar de "Editar". |

**`EAC-05` sobre las rutas de CU-01:** sin token, `GET`, `POST` y `PUT /api/organizador/eventos` → `401`; con token alterado → `401`. Un evento de otro organizador o inexistente → `404 "El evento no existe."`.

## 2. Validación arquitectónica

| Verificación | Resultado | Evidencia |
| :--- | :--- | :--- |
| Regla de dependencia (`ADR-001`) | Cumple | `npx depcruise hexagono adaptadores configuracion main.ts --config .dependency-cruiser.cjs` → `no dependency violations found (34 modules, 70 dependencies cruised)`. |
| Núcleo sin infraestructura | Cumple | `grep -rn "adaptadores\|express\|pg\|epayco\|resend" src/backend/hexagono/` → sin resultados. |
| Sin reloj directo (`ADR-008`) | Cumple | `grep -rn "new Date" src/backend/hexagono/` → sin resultados. La fecha del evento se convierte de texto a `Date` en `rutas-organizador-eventos.ts`, fuera del núcleo. |
| Reglas de negocio en el dominio | Cumple | Aforo, precio y nombre en `Localidad`; al menos una localidad, nombres únicos y edición solo en `BORRADOR` en `Evento.actualizarBorrador`. Las rutas solo validan tipos con `zod`. |
| Persistencia en una transacción (`ADR-005`) | Cumple | `RepositorioEventosPG.guardar` hace `BEGIN`, guarda evento y localidades, y `COMMIT` o `ROLLBACK`. |
| Glosario | Cumple | `Evento`, `Localidad`, `EstadoEvento`, `GestionarEventoBorrador`, `RepositorioEventos`, `ServicioGestionarEventoBorrador`, `RepositorioEventosPG`, como en `plan.md`. |
| Un commit por tarea | Cumple | `git log`: `T-01` a `T-07` (CU-01), cada uno con su casilla en `tasks.md`. |

## 3. Hallazgos y decisiones

1. **`RepositorioEventos` sin `listarPublicados`.** `plan.md` lo nombra, pero ningún escenario de CU-01 lo usa. CU-03 lo agrega como `listarCarteleraPublicada(ahora)` en su `T-01`.
2. **La pantalla se muestra dentro de `LoginOrganizador.tsx`.** `T-07` solo lista `GestionEventos.tsx`, pero la gestión necesita la sesión. Por eso el panel del organizador muestra `GestionEventos` cuando hay sesión activa, y le pasa el encabezado `Authorization`.
3. **Hora del evento en hora de Colombia.** El formulario captura la hora local (UTC−5) y la envía en ISO con `-05:00`. La API exige zona horaria en `fechaHoraInicio`.
4. **Dependencia con CU-09.** Esta rama parte de la de CU-09 (usa `requiereOrganizador`). Debe integrarse después del PR de CU-09.
