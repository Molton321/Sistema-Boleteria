# Plan técnico — CU-01: Gestionar evento y localidades en borrador

> **Traza:** `CU-01`, `RN-02`, `EAC-05`, `PA-03`, `ADR-001`, `ADR-002`, `ADR-003`, `ADR-004`, `ADR-005`, `ADR-009`  
> **Revisión requerida:** Alejandro y Milton (Gerentes de desarrollo)

## 1. Decisiones arquitectónicas que aplican
- **`ADR-001` (Propuesto):** Reglas de estado `BORRADOR`, validación de localidades (al menos 1, aforo > 0, precio >= 0 COP) e inmutabilidad post-publicación viven exclusivamente en `hexagono/dominio/evento.ts` y `localidad.ts`.
- **`ADR-005` (Propuesto):** Persistencia relacional en tablas `eventos` y `localidades` mediante `AdaptadorPostgreSQL`.
- **`ADR-009` (Aceptado):** Rutas protegidas por `middleware-autenticacion.ts` (JWT del Organizador).

## 2. Componentes por capa (según `docs/vistas/03-desarrollo.md`)

| Capa | Archivo planeado | Responsabilidad |
| :--- | :--- | :--- |
| `hexagono/dominio/` | `src/backend/hexagono/dominio/localidad.ts` | Entidad `Localidad` (nombre, aforo > 0, precioCOP entero >= 0). |
| `hexagono/dominio/` | `src/backend/hexagono/dominio/evento.ts` | Entidad `Evento`, `EstadoEvento` (`BORRADOR`, `PUBLICADO`, `CANCELADO`) y método `actualizarLocalidades()` que rechaza cambios fuera de `BORRADOR`. |
| `hexagono/puertos/entrada/` | `src/backend/hexagono/puertos/entrada/gestionar-evento-borrador.ts` | Interfaz `GestionarEventoBorrador` (`crearBorrador`, `actualizarBorrador`, `listarEventosOrganizador`) + DTOs simples. |
| `hexagono/puertos/salida/` | `src/backend/hexagono/puertos/salida/repositorio-eventos.ts` | Interfaz `RepositorioEventos` (`guardar`, `buscarPorId`, `listarPorOrganizador`, `listarPublicados`). |
| `hexagono/aplicacion/` | `src/backend/hexagono/aplicacion/servicio-gestionar-evento-borrador.ts` | Implementa `GestionarEventoBorrador` dentro de `ModuloEventos`. |
| `adaptadores/salida/persistencia/` | `src/backend/adaptadores/salida/persistencia/repositorio-eventos-pg.ts` | Implementa `RepositorioEventos` en PostgreSQL dentro de transacción para evento + localidades. |
| `adaptadores/entrada/http/` | `src/backend/adaptadores/entrada/http/rutas-organizador-eventos.ts` | Expone `GET/POST/PUT /api/organizador/eventos` protegidos por JWT. |
| `src/frontend/` | `src/frontend/src/paginas/organizador/GestionEventos.tsx` | Pantalla administrativa para listar, crear y editar eventos en borrador y sus localidades. |

## 3. Flujo de ejecución
1. El Organizador autenticado envía `POST /api/organizador/eventos` o `PUT /api/organizador/eventos/:id`.
2. `AdaptadorHttp` verifica JWT (`EAC-05`) y traduce el JSON a DTO de `GestionarEventoBorrador`.
3. `ServicioGestionarEventoBorrador` instancia o recupera `Evento`, ejecuta las validaciones de dominio (incluyendo el rechazo si `estado !== BORRADOR`) y persiste mediante `RepositorioEventos`.
4. Errores de dominio se traducen en `AdaptadorHttp` a HTTP `400`/`409`/`422` (`PA-03`).

## 4. Cobertura de escenarios (`spec.md`)

| Escenario | Componentes que lo cubren |
| :--- | :--- |
| Crear evento en borrador con localidades | `Evento`, `Localidad`, `ServicioGestionarEventoBorrador`, `RepositorioEventosPG`, `rutas-organizador-eventos.ts`, `GestionEventos.tsx` |
| Modificar localidades en borrador | `Evento.actualizarLocalidades`, `ServicioGestionarEventoBorrador`, `RepositorioEventosPG` |
| Rechazar evento sin localidades o valores inválidos | `Evento`, `Localidad`, `ErroresDominio` |
| Impedir modificación de localidades si está publicado | `Evento.actualizarLocalidades`, `ErroresDominio` |

## 5. Fuera de alcance (MVP)
- Publicación en cartelera (`CU-02`), cancelación (`CU-07`), eliminación física de eventos o numeración individual de sillas.
