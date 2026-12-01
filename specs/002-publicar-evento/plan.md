# Plan técnico — CU-02: Publicar evento en cartelera

> **Traza:** `CU-02`, `RN-02`, `RT-04`, `EAC-05`, `ADR-001`, `ADR-008`, `ADR-009`  
> **Revisión requerida:** Alejandro y Milton (Gerentes de desarrollo)

## 1. Decisiones arquitectónicas que aplican
- **`ADR-001` (Propuesto):** La transición de estado `Evento.publicar(ahora)` es una regla pura de dominio en `hexagono/dominio/evento.ts`.
- **`ADR-008` (Aceptado):** La verificación de que la hora de inicio sea posterior al instante actual usa exclusivamente `reloj.ahora()`.
- **`ADR-009` (Aceptado):** Protegido con JWT de Organizador.

## 2. Componentes por capa (según `docs/vistas/03-desarrollo.md`)

| Capa | Archivo planeado | Responsabilidad |
| :--- | :--- | :--- |
| `hexagono/dominio/` | `src/backend/hexagono/dominio/evento.ts` | Método `publicar(ahora: Date)` validando estado `BORRADOR`, >= 1 localidad y `fechaHoraInicio > ahora`. |
| `hexagono/puertos/entrada/` | `src/backend/hexagono/puertos/entrada/publicar-evento.ts` | Interfaz `PublicarEvento` y DTO `ResultadoEvento`. |
| `hexagono/puertos/salida/` | `repositorio-eventos.ts`, `reloj.ts` | Reutiliza `RepositorioEventos` y puerto `Reloj` (`IT-02`). |
| `hexagono/aplicacion/` | `src/backend/hexagono/aplicacion/servicio-publicar-evento.ts` | Implementa `PublicarEvento` dentro de `ModuloEventos`. |
| `adaptadores/entrada/http/` | `src/backend/adaptadores/entrada/http/rutas-organizador-eventos.ts` | Agrega endpoint `POST /api/organizador/eventos/:id/publicar` protegido por JWT. |
| `src/frontend/` | `src/frontend/src/paginas/organizador/GestionEventos.tsx` | Botón "Publicar evento" y bloqueo visual de edición de localidades tras publicar. |

## 3. Flujo de ejecución
1. `AdaptadorHttp` recibe `POST /api/organizador/eventos/:id/publicar` con JWT válido.
2. `ServicioPublicarEvento` recupera el `Evento` desde `RepositorioEventos`, obtiene `ahora = reloj.ahora()` e invoca `evento.publicar(ahora)`.
3. Persiste el estado `PUBLICADO` en `RepositorioEventos` y retorna el DTO actualizado.

## 4. Cobertura de escenarios (`spec.md`)

| Escenario | Componentes que lo cubren |
| :--- | :--- |
| Publicación exitosa de borrador | `Evento.publicar`, `ServicioPublicarEvento`, `RepositorioEventosPG`, `rutas-organizador-eventos.ts`, `GestionEventos.tsx` |
| Rechazar publicación si ya publicado o cancelado | `Evento.publicar`, `ErroresDominio` |
| Rechazar publicación con hora de inicio pasada | `Evento.publicar`, puerto `Reloj`, `ServicioPublicarEvento` |

## 5. Fuera de alcance (MVP)
- Despublicar un evento (la regla de negocio solo contempla cancelar mediante `CU-07`).
