# Vista física — Despliegue e infraestructura (C4 Despliegue)

Describe sobre qué nodos, procesos, contenedores Docker y protocolos de red se despliegan los contenedores de la [Vista de procesos](02-procesos.md) para garantizar una ejecución reproducible desde cero (`RT-05`), persistencia relacional aislada (`RT-03`, `ADR-005`), configuración externa sin recompilar (`RT-02`, `PA-05`) y recepción de webhooks Sandbox (`R-02`).

---

## 1. Presentación principal

Diagrama C4 de despliegue (Vista física):  
[docs/diagramas/04-fisica.puml](../diagramas/04-fisica.puml)

> **Convención de lectura:** Cada caja con borde exterior representa un nodo de ejecución (dispositivo cliente, entorno Node.js, contenedor Docker o nube externa). Dentro de cada nodo se muestran los contenedores de la vista de procesos que aloja y sus puertos/protocolos de conexión.

---

## 2. Catálogo de elementos

| Nodo | Contenedores que aloja | Características | Conexiones |
| :--- | :--- | :--- | :--- |
| **Dispositivo del usuario** `[Navegador web]` | `Interfaz Web (SPA)` en ejecución | Navegador moderno de `Comprador` u `Organizador`; sin lógica de negocio ni acceso directo a base de datos ni credenciales externas. | Descarga activos de `Servidor Frontend` (`:5173`) y consume `API de Boletería` (`HTTP/HTTPS JSON :3000`). |
| **Servidor Frontend** `[Vite / Nginx — :5173]` | `Interfaz Web` (activos estáticos React + TS) | Sirve la SPA en desarrollo con Vite (`npm run dev`, puerto `5173`) o estáticos compilados (`npm run build`) en despliegue institucional (`ADR-004`). | Atiende navegadores de usuarios; configura `VITE_API_URL` apuntando al backend. |
| **Entorno Node.js 22** `[Host — :3000]` | `API de Boletería` y `ScriptDatosDemo` (CLI) | Ejecuta el monolito modular hexagonal (`ADR-002`, `ADR-003`) y lee el archivo `.env` al arrancar (`PAYMENT_GATEWAY`, `MESSAGING_PROVIDER`, `CLOCK_MODE`, `DATABASE_URL`, `JWT_SECRET`) sin modificar código (`PA-05`). | Escucha REST/webhooks en `:3000`; se conecta por red local a `boleteria-postgres` (`TCP/SQL :5432`) y por Internet (`HTTPS :443`) a `Pasarela de pago` y `Servicio de mensajería`. |
| **Docker Engine / `boleteria-postgres`** `[postgres:16-alpine — :5432]` | `Base de datos PostgreSQL` (`boleteria_cultural`) | Gestionado por `docker-compose.yml` con zona horaria `America/Bogota` (`S-06`), `healthcheck` con `pg_isready` y volumen persistente `boleteria_pgdata` (`ADR-005`). Aloja también la tabla `sia_personas` para `AdaptadorSIASimulado` (`ADR-009`). | Accesible únicamente desde la red local (`localhost:5432`) para `API de Boletería` y `ScriptDatosDemo`. |
| **Túnel HTTPS local / Stripe CLI** `[stripe listen / cloudflared / ngrok — opcional]` | Ninguno (puente de red) | Reenvía webhooks firmados de **Stripe Test Mode** hacia el backend local durante desarrollo y demostración (`S-04`, `R-02`, `ADR-010`). Complementado por consulta activa al API de Stripe; **no es necesario** al operar con `PAYMENT_GATEWAY=simulada` (`ADR-011`). | Recibe `HTTPS :443` desde `Stripe` y reenvía `HTTP :3000` a `API de Boletería`. |
| **Servicios externos en Internet** | `Pasarela de pago (Stripe Test Mode)` y `Servicio de mensajería` | Servicios en nube gestionados por terceros en cuentas gratuitas/de prueba (`RN-04`): **Stripe Test Mode** (`ADR-010`) y **Resend / SMTP** (`ADR-007`). Cuando se activa `PAYMENT_GATEWAY=simulada` (`ADR-011`), la pasarela de respaldo corre localmente dentro de `API de Boletería` sin tráfico saliente a Internet. | Comunicación cifrada `HTTPS :443` (Stripe, Resend) o `SMTP` (Nodemailer). |

---

## 3. Justificación (Drivers y ADRs)

- **`RT-03`, `EAC-02` y `ADR-005`:** Desplegar PostgreSQL 16 en Docker Compose con volumen persistente `boleteria_pgdata` asegura entorno idéntico para los 3 integrantes y el docente, con transacciones ACID reales (`SELECT ... FOR UPDATE`) y `TZ=America/Bogota` (`S-06`).
- **`RT-05` y `RN-04`:** Toda la pila corre localmente a costo cero con 3 comandos documentados en `README.md` (`docker compose up -d`, `npm run migrate && npm run seed`, y arranque de backend + frontend), y puede trasladarse a un servidor institucional universitario sin cambios de código.
- **`RT-02`, `EAC-01` y `PA-05`:** El archivo `.env` montado en el nodo `Entorno Node.js 22` permite alternar pasarela de pago, servicio de mensajería y modo de reloj (`system`/`controllable`) en menos de 2 minutos reiniciando el proceso backend.
- **`R-02`, `S-04`, `ADR-010` y `ADR-011`:** El nodo opcional `Túnel HTTPS local / Stripe CLI` resuelve la recepción de webhooks asíncronos de Stripe Test Mode en máquinas locales sin requerir IP pública fija, y `PAYMENT_GATEWAY=simulada` provee continuidad local ante cualquier falla de red.
- **`EAC-04`:** Mantener `API de Boletería` y `boleteria-postgres` en la misma red local minimiza la latencia SQL (< 5 ms), dejando margen holgado para cumplir el objetivo < 2 s.

---

## 4. Comportamiento

Los escenarios `+1` atraviesan estos nodos físicos de la siguiente forma:
- **`ESC-01` ([cu04-reservar-boletas.puml](../diagramas/secuencias/cu04-reservar-boletas.puml)):** tráfico `Dispositivo del usuario` → `Entorno Node.js 22` (`:3000`) → `boleteria-postgres` (`:5432`) en red local (garantizando `EAC-04` < 2 s y `EAC-02` sin sobreventa).
- **`ESC-02` ([cu05-pagar-reserva-boletas.puml](../diagramas/secuencias/cu05-pagar-reserva-boletas.puml)) y `ESC-03` ([cu06-confirmacion-tardia.puml](../diagramas/secuencias/cu06-confirmacion-tardia.puml)):** cruzan la frontera de Internet desde `Entorno Node.js 22` hacia `Stripe Test Mode` y `Servicio de mensajería` (`HTTPS :443`), regresando por `Túnel HTTPS local / Stripe CLI` (webhook) o validación activa por referencia externa; en modo respaldo (`PAYMENT_GATEWAY=simulada`), la pasarela se resuelve localmente dentro de `Entorno Node.js 22`.
- **`ESC-04` ([cu07-cancelar-evento.puml](../diagramas/secuencias/cu07-cancelar-evento.puml)):** `Organizador` desde su navegador invoca con JWT a `Entorno Node.js 22`, que actualiza `boleteria-postgres` y despacha reembolsos y avisos hacia `Servicios externos en Internet`.

---

## 5. Vistas relacionadas

- **[Vista de procesos (02-procesos.md)](02-procesos.md):** cada contenedor definido en procesos aparece alojado explícitamente en un nodo de esta vista.
- **[Contexto del sistema (contexto.md)](../contexto.md):** cada sistema externo del contexto aparece aquí con su protocolo y puerto de red.
- **[Vista de desarrollo (03-desarrollo.md)](03-desarrollo.md):** detalla el cableado interno de `.env` y adaptadores dentro del nodo `Entorno Node.js 22`.
