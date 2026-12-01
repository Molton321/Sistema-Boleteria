# Plan técnico — CU-03: Consultar cartelera y cupo disponible

> **Traza:** `CU-03`, `EAC-04`, `RT-04`, `RN-02`, `ADR-001`, `ADR-003`, `ADR-004`, `ADR-005`, `ADR-008`  
> **Revisión requerida:** Alejandro y Milton (Gerentes de desarrollo)

## 1. Decisiones arquitectónicas que aplican
- **`ADR-001` (Propuesto):** El cálculo de disponibilidad y estado de venta vive en el núcleo; el frontend solo renderiza DTOs.
- **`ADR-005` (Propuesto):** Consulta agregada parametrizada en PostgreSQL (`AdaptadorPostgreSQL`) recibiendo `ahora` desde `Reloj` (jamás `NOW()` de SQL).
- **`ADR-008` (Aceptado):** Vigencia de reservas y cierre de venta evaluados exclusivamente con `reloj.ahora()`.

## 2. Componentes por capa (según `docs/vistas/03-desarrollo.md`)

| Capa | Archivo planeado | Responsabilidad |
| :--- | :--- | :--- |
| `hexagono/puertos/entrada/` | `src/backend/hexagono/puertos/entrada/consultar-cartelera.ts` | Interfaz `ConsultarCartelera` y DTOs `EventoCarteleraDTO`, `LocalidadCarteleraDTO`. |
| `hexagono/puertos/salida/` | `repositorio-eventos.ts`, `reloj.ts` | Método `listarCarteleraPublicada(ahora: Date)` en `RepositorioEventos` y puerto `Reloj`. |
| `hexagono/aplicacion/` | `src/backend/hexagono/aplicacion/servicio-consultar-cartelera.ts` | Implementa `ConsultarCartelera` dentro de `ModuloEventos`, marcando `ventaAbierta = fechaHoraInicio > ahora`. |
| `adaptadores/salida/persistencia/` | `src/backend/adaptadores/salida/persistencia/repositorio-eventos-pg.ts` | Consulta SQL optimizada con `LEFT JOIN` sobre `boletas` y `reservas` filtrando `estado = 'VIGENTE' AND fecha_vencimiento > $1`. |
| `adaptadores/entrada/http/` | `src/backend/adaptadores/entrada/http/rutas-publicas-cartelera.ts` | Expone `GET /api/eventos` y `GET /api/eventos/:id` (públicos, sin autenticación). |
| `src/frontend/` | `src/frontend/src/paginas/comprador/CarteleraEventos.tsx` | Pantalla pública de cartelera con localidades, precios COP, cupo disponible y aviso de venta cerrada. |

## 3. Flujo de ejecución
1. El Comprador abre la cartelera y el frontend solicita `GET /api/eventos`.
2. `AdaptadorHttp` invoca `ConsultarCartelera.ejecutar()`.
3. `ServicioConsultarCartelera` lee `ahora = reloj.ahora()`, consulta `RepositorioEventos.listarCarteleraPublicada(ahora)` y retorna únicamente eventos en `PUBLICADO` con `cupoDisponible` exacto e indicador `ventaAbierta`.

## 4. Cobertura de escenarios (`spec.md`)

| Escenario | Componentes que lo cubren |
| :--- | :--- |
| Listar únicamente eventos publicados con cupo real | `ServicioConsultarCartelera`, `RepositorioEventosPG`, `rutas-publicas-cartelera.ts`, `CarteleraEventos.tsx` |
| Liberar cupo al vencer reserva tras 10 min | `RepositorioEventosPG` (filtro `fecha_vencimiento > ahora`), puerto `Reloj` |
| Indicar venta cerrada al alcanzar hora de inicio | `ServicioConsultarCartelera`, entidad `Evento`, puerto `Reloj` |
| Desempeño < 2 s (`EAC-04`) | Consulta SQL agregada única con índices en `eventos(estado)` y `reservas(localidad_id, estado, fecha_vencimiento)` |

## 5. Fuera de alcance (MVP)
- Buscador avanzado con filtros combinados, paginación compleja o mapa de sillas.
