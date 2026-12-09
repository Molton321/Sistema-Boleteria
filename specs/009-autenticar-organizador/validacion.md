# Validación — CU-09: Autenticar organizador

> **Traza:** `CU-09`, `EAC-05`, `PA-02`, `RT-05`, `ADR-009`
> **Rama:** `feat/cu09-autenticar-organizador` · **Revisa:** Juan Manuel (Gerente de calidad y proceso) y un gerente de desarrollo
> **Entorno de la prueba:** PostgreSQL 16 con `npm run migrate` y `npm run seed`; API con `npx tsx main.ts`; frontend con `npm run dev`.

## 1. Validación funcional

| Escenario | Resultado | Evidencia verificable |
| :--- | :--- | :--- |
| Inicio de sesión exitoso con credenciales válidas | Cumple | `POST /api/organizador/login` con `organizador@ucaldas.edu.co` / `Cultura2026!` → `200` con `token`, `organizadorId = 11111111-1111-4111-8111-111111111111`, `nombre = Oficina de Cultura Universitaria`. El token abre `GET /api/organizador/sesion` → `200`. En la web, `/organizador` muestra "Sesión iniciada como organizador@ucaldas.edu.co" y la sesión se mantiene al recargar. |
| Rechazo por contraseña incorrecta | Cumple | Mismo correo con contraseña `mala` → `401 {"error":"NO_AUTORIZADO","mensaje":"Credenciales inválidas."}`; la respuesta no trae token. En la web aparece "Credenciales inválidas." y no se guarda sesión. |
| Rechazo por correo no registrado | Cumple | `nadie@ucaldas.edu.co` → `401` con el mismo mensaje genérico `Credenciales inválidas.`; no revela si el correo existe (`ServicioAutenticarOrganizador` lanza el mismo `ErrorCredencialesInvalidas` en ambos casos). |
| Bloqueo de operaciones administrativas sin credencial válida (`EAC-05`) | Cumple (mecanismo) | `middleware-autenticacion.ts` sobre `GET /api/organizador/sesion`: sin encabezado → `401`; token `abc.def.ghi` → `401`; token con la firma alterada → `401`; token vencido (`JWT_EXPIRES_IN=2s`, consulta a los 3 s) → `401`. Las rutas de crear, modificar, publicar y cancelar eventos todavía no existen (CU-01, CU-02, CU-07): cada una debe montar `requiereOrganizador` y verificar este escenario en su propio `validacion.md`. |

Otra comprobación: `POST /api/organizador/login` con cuerpo vacío → `400 {"error":"VALIDACION","mensaje":"Debe enviar correo y contraseña."}`.

## 2. Validación arquitectónica

| Verificación | Resultado | Evidencia |
| :--- | :--- | :--- |
| Regla de dependencia (`ADR-001`) | Cumple | `npx depcruise hexagono adaptadores configuracion main.ts --config .dependency-cruiser.cjs` → `no dependency violations found (27 modules, 52 dependencies cruised)`. |
| Núcleo sin infraestructura | Cumple | `grep -rn "adaptadores\|express\|pg\|epayco\|resend" src/backend/hexagono/` → sin resultados. |
| Reloj solo por puerto (`ADR-008`) | Cumple | `grep -rnE "new Date\(\s*\)\|Date\.now" src/backend/hexagono/` → sin resultados. El vencimiento del token se calcula en `AdaptadorJWT`, fuera del núcleo. |
| Criptografía y JWT fuera del núcleo (`ADR-009`) | Cumple | Hash `scrypt` y firma `HS256` solo en `adaptadores/salida/seguridad/adaptador-jwt.ts`; el núcleo usa el puerto `ServicioAutenticacion`. |
| Contraseña compatible con los datos demo | Cumple | La tabla `organizadores` guarda `scrypt:<salt>:<hash>`; `AdaptadorJWT.verificarContrasena` usa el mismo formato y compara con `crypto.timingSafeEqual`. |
| Glosario (`docs/arquitectura.md` §10) | Cumple | Nombres usados: `Organizador`, `AutenticarOrganizador`, `ServicioAutenticarOrganizador`, `RepositorioOrganizadores`, `ServicioAutenticacion`, `AdaptadorJWT`, como en `plan.md`. |
| Un commit por tarea | Cumple | `git log`: `T-01` a `T-06` (CU-09), cada uno con su casilla marcada en `tasks.md`. |

## 3. Hallazgos y decisiones

1. **JWT con `crypto` de Node en lugar de `jsonwebtoken`.** `plan.md` menciona `jsonwebtoken`, pero no está en `package.json`. Se firmó el token HS256 con el módulo `crypto`, que `ADR-003` ya contempla, para no agregar una dependencia ni chocar con `package-lock.json` de la rama de CU-05. Si el equipo prefiere `jsonwebtoken`, el cambio queda dentro de `adaptador-jwt.ts` y no toca el núcleo.
2. **Ruta adicional `GET /api/organizador/sesion`.** No está en `plan.md`. Se agregó para que la pantalla compruebe que el token sigue vigente y para poder demostrar `EAC-05` antes de que existan las rutas de eventos.
3. **`servidor-http.ts` recibe `rutasAdicionales`.** No estaba en la lista de archivos de `T-05`, pero sin ese cambio las rutas no se pueden montar antes de `middleware-errores`. Es el mismo cambio que trae la rama de CU-05, para que ambos PR no choquen.
4. **Pendiente para CU-01, CU-02 y CU-07:** montar `requiereOrganizador` en sus rutas administrativas y repetir la prueba de `EAC-05` sobre ellas.
