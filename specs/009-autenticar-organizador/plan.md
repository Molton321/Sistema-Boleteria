# Plan técnico — CU-09: Autenticar organizador

> **Traza:** `CU-09`, `EAC-05`, `PA-02`, `PA-03`, `RT-01`, `RT-05`, `ADR-001`, `ADR-003`, `ADR-004`, `ADR-005`, `ADR-009`  
> **Revisión requerida:** Alejandro y Milton (Gerentes de desarrollo)

## 1. Decisiones arquitectónicas que aplican
- **`ADR-001` (Propuesto):** Hexagonal; hashing de contraseñas y firma/verificación JWT viven en `adaptadores/salida/seguridad/`, nunca dentro de `hexagono/`.
- **`ADR-003` / `ADR-004` / `ADR-005` (Propuesto):** TypeScript + Express en `AdaptadorHttp`, PostgreSQL en `AdaptadorPostgreSQL`, pantalla de inicio de sesión en React (`src/frontend/`).
- **`ADR-009` (Aceptado):** Organizador autenticado con correo/contraseña y JWT; Comprador permanece sin contraseña.

## 2. Componentes por capa (según `docs/vistas/03-desarrollo.md`)

| Capa | Archivo planeado | Responsabilidad |
| :--- | :--- | :--- |
| `hexagono/dominio/` | `src/backend/hexagono/dominio/organizador.ts` | Entidad `Organizador` (`id`, `nombre`, `correo`, `hashContrasena`). |
| `hexagono/dominio/` | `src/backend/hexagono/dominio/errores-dominio.ts` | Error `ErrorCredencialesInvalidas` y `ErrorNoAutorizado` (`PA-03`). |
| `hexagono/puertos/entrada/` | `src/backend/hexagono/puertos/entrada/autenticar-organizador.ts` | Interfaz `AutenticarOrganizador` + DTOs `SolicitudAutenticacion` y `ResultadoAutenticacion`. |
| `hexagono/puertos/salida/` | `src/backend/hexagono/puertos/salida/repositorio-organizadores.ts` | Interfaz `RepositorioOrganizadores` (`buscarPorCorreo`). |
| `hexagono/puertos/salida/` | `src/backend/hexagono/puertos/salida/servicio-autenticacion.ts` | Interfaz `ServicioAutenticacion` (`verificarContrasena`, `generarToken`, `verificarToken`). |
| `hexagono/aplicacion/` | `src/backend/hexagono/aplicacion/servicio-autenticar-organizador.ts` | Implementa `AutenticarOrganizador` dentro de `ModuloAutenticacion`. |
| `adaptadores/salida/persistencia/` | `src/backend/adaptadores/salida/persistencia/repositorio-organizadores-pg.ts` | Implementa `RepositorioOrganizadores` contra tabla `organizadores`. |
| `adaptadores/salida/seguridad/` | `src/backend/adaptadores/salida/seguridad/adaptador-jwt.ts` | Implementa `ServicioAutenticacion` usando `bcrypt`/`scrypt` y `jsonwebtoken` con `JWT_SECRET`. |
| `adaptadores/entrada/http/` | `src/backend/adaptadores/entrada/http/rutas-autenticacion.ts` y `middleware-autenticacion.ts` | Expone `POST /api/organizador/login` y middleware Bearer JWT que retorna HTTP 401/403 (`EAC-05`). |
| `src/frontend/` | `src/frontend/src/paginas/organizador/LoginOrganizador.tsx` | Pantalla de login del Organizador y manejo del token en sesión web. |

## 3. Flujo de ejecución
1. `AdaptadorHttp` recibe `POST /api/organizador/login` con `{ correo, contrasena }` y traduce a `SolicitudAutenticacion`.
2. `ServicioAutenticarOrganizador` consulta `RepositorioOrganizadores.buscarPorCorreo(correo)`.
3. Si no existe o `ServicioAutenticacion.verificarContrasena` devuelve `false`, lanza `ErrorCredencialesInvalidas` (mensaje genérico, traducido a HTTP `401`).
4. Si coincide, genera token con `ServicioAutenticacion.generarToken(organizador)` y retorna `ResultadoAutenticacion`.
5. En rutas administrativas (`/api/organizador/eventos/*`), `middleware-autenticacion.ts` valida el encabezado `Authorization: Bearer <token>` vía `ServicioAutenticacion.verificarToken`, rechazando con `401` cualquier petición sin token válido.

## 4. Cobertura de escenarios (`spec.md`)

| Escenario | Componentes que lo cubren |
| :--- | :--- |
| Inicio de sesión exitoso con credenciales válidas | `ServicioAutenticarOrganizador`, `RepositorioOrganizadoresPG`, `AdaptadorJWT`, `rutas-autenticacion.ts`, `LoginOrganizador.tsx` |
| Rechazo por contraseña incorrecta | `ServicioAutenticarOrganizador`, `AdaptadorJWT`, `ErrorCredencialesInvalidas` |
| Rechazo por correo no registrado | `ServicioAutenticarOrganizador`, `RepositorioOrganizadoresPG`, `ErrorCredencialesInvalidas` |
| Bloqueo de operaciones administrativas sin credencial válida (`EAC-05`) | `middleware-autenticacion.ts`, `AdaptadorJWT` |

## 5. Fuera de alcance (MVP)
- Registro público de nuevos organizadores (se cargan por el script de datos demo `IT-03`).
- Recuperación de contraseña, refresco de tokens o autenticación de compradores (prohibida por `RNeg-03`).
