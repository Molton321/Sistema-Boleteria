# Sistema de Boletería — Eventos Culturales de la Universidad

Proyecto final del curso **Arquitectura de Soluciones de Software** (Universidad de Caldas).  
Aplicación web MVP para la gestión y venta en línea de boletas de eventos culturales universitarios (conciertos, obras de teatro y conferencias), diseñada para permitir el **intercambio de pasarela de pago y servicio de mensajería solo por configuración (`.env`) sin modificar el núcleo del negocio**, con persistencia relacional y manejo del tiempo mediante puerto `Reloj`.

> **Estado actual:** Entrega final **`v1.0`** (Iteración 2 cerrada). Arquitectura hexagonal en TypeScript/React/PostgreSQL 16 con `CU-01`–`CU-07` y `CU-09` funcionales de extremo a extremo, puerto `Reloj`, SIA simulado, pasarelas intercambiables (`stripe` / `simulada` según [`ADR-010`](docs/adr/ADR-010-reemplazo-pasarela-principal-stripe.md) y [`ADR-011`](docs/adr/ADR-011-segunda-pasarela-simulada-respaldo.md)) y mensajería intercambiable (`resend` / `nodemailer` según [`ADR-007`](docs/adr/ADR-007-servicio-mensajeria-notificaciones.md)) vía `.env`.

---

## Equipo de desarrollo (Roles TSPi)

| Integrante | Usuario GitHub | Rol TSPi primario | Rol TSPi secundario |
| :--- | :--- | :--- | :--- |
| **Alejandro** | `@AlejoPress4` | Líder de equipo | Gerente de desarrollo *(compartido)* |
| **Juan Manuel** | `@Aguirre1124` | Gerente de planeación | Gerente de calidad y proceso |
| **Milton** | `@Molton321` | Gerente de soporte | Gerente de desarrollo *(compartido)* |

Detalle de responsabilidades y acuerdos en [docs/equipo/roles.md](docs/equipo/roles.md) y [docs/equipo/normas.md](docs/equipo/normas.md).

---

## Mapa del repositorio

```text
.
├── AGENTS.md                        # Reglas permanentes para el agente de IA (SDD)
├── prompts/                         # Instrucciones reutilizables por fase SDD (0 a 5)
├── docs/
│   ├── arquitectura.md              # Mapa central de la arquitectura (arc42)
│   ├── vision.md                    # Visión, objetivos de negocio, alcance MVP y stakeholders
│   ├── drivers.md                   # Casos de uso, escenarios ISO/IEC 25010, restricciones y matriz
│   ├── USO_IA.md                    # Declaración de uso de IA y revisiones humanas
│   ├── adr/                         # Registros de Decisiones Arquitectónicas (ADR-001 a ADR-011)
│   ├── vistas/                      # Vistas 4+1 completas (01-logica, 02-procesos, 03-desarrollo, 04-fisica)
│   ├── diagramas/                   # Diagramas PlantUML (.puml) versionados como texto
│   ├── equipo/                      # Normas, roles TSPi, checklist PR y alineación inicial
│   └── ceremonias/                  # Actas de planeación, revisión y retrospectiva por iteración
├── specs/                           # Especificaciones SDD por caso de uso (spec, plan, tasks, validacion)
└── src/                             # Código fuente (backend hexagonal + frontend React/Vite)
```

---

## Navegación rápida

- **Documento maestro de arquitectura:** [docs/arquitectura.md](docs/arquitectura.md)
- **Visión del producto (MVP):** [docs/vision.md](docs/vision.md)
- **Drivers y priorización:** [docs/drivers.md](docs/drivers.md)
- **Registro de decisiones iniciales (`/grill-me`):** [docs/equipo/alineacion-inicial.md](docs/equipo/alineacion-inicial.md)
- **Actas de Iteración 1:** [planeacion.md](docs/ceremonias/iteracion-01/planeacion.md) · [revision.md](docs/ceremonias/iteracion-01/revision.md) · [retrospectiva.md](docs/ceremonias/iteracion-01/retrospectiva.md)
- **Actas de Iteración 2 (`v1.0`):** [planeacion.md](docs/ceremonias/iteracion-02/planeacion.md) · [cambio-pasarelas.md](docs/ceremonias/iteracion-02/cambio-pasarelas.md) · [revision.md](docs/ceremonias/iteracion-02/revision.md) · [retrospectiva.md](docs/ceremonias/iteracion-02/retrospectiva.md)
- **Checklist de Pull Requests y tablero GitHub Projects:** [docs/equipo/checklist-pr.md](docs/equipo/checklist-pr.md)

---

## Instalación y ejecución desde cero

### Requisitos previos
- **Node.js** `>= 20` y **npm** `>= 10`
- **Docker** y **Docker Compose** (para PostgreSQL 16)

### 1. Configurar variables de entorno
Copia la plantilla en la raíz del repositorio:

```bash
cp .env.example .env
```

Variables clave para cambiar adaptadores **sin editar código fuente** (`RT-02`, `RT-04`):
- `CLOCK_MODE`: `controllable` (habilita `/api/reloj` y la barra superior en la UI para demostración) o `system` (hora real, bloquea modificaciones con HTTP 403).
- `PAYMENT_GATEWAY`: `stripe` (Stripe Test Mode, `ADR-010`) o `simulada` (Pasarela Simulada offline de respaldo, `ADR-011`). Cambiar entre `stripe` y `simulada` solo requiere editar `.env` y reiniciar el backend (`< 2 min`, `0` cambios en `src/backend/hexagono/`).
- `MESSAGING_PROVIDER`: `resend` (Resend API) o `nodemailer` (SMTP / Nodemailer).

### 2. Levantar PostgreSQL 16
```bash
docker compose up -d
```

### 3. Instalar dependencias, migrar esquema y cargar datos de demostración
```bash
# Backend
cd src/backend
npm install
npm run migrate
npm run seed

# Frontend (en otra terminal o regresando a la raíz)
cd ../frontend
npm install
```

### 4. Ejecutar el sistema (dos terminales)
- **Terminal 1 — Backend (http://localhost:3000):**
  ```bash
  cd src/backend
  npm run dev
  ```
- **Terminal 2 — Frontend (http://localhost:5173):**
  ```bash
  cd src/frontend
  npm run dev
  ```

### 5. Datos de demostración cargados por `npm run seed`
- **Organizador (panel administrativo):** `organizador@ucaldas.edu.co` / `Cultura2026!` *(hash `scrypt:<salt>:<hash>`)*
- **Eventos precargados:** 2 publicados (`Concierto Orquesta Sinfónica Universitaria`, `Obra de Teatro: Voces del Campus` con aforo 4 para pruebas de concurrencia) y 1 en borrador.
- **SIA simulado (`sia_personas`):**
  - `1001001001` → **Estudiante** (50 % de descuento en 1 boleta por evento)
  - `1002002002` → **Egresado** (30 % de descuento en 1 boleta por evento)
  - `1003003003` → **Estudiante y Egresado** (aplica el mayor descuento: 50 %)
  - `1004004004` (o cualquier otro documento no registrado) → **Público general** (0 %)

### 6. Intercambio de pasarela, mensajería y pruebas de webhooks (`RT-02`, `EAC-01`)
- **Cambiar pasarela en `< 2 min` sin tocar el núcleo:** edita `PAYMENT_GATEWAY=stripe` o `PAYMENT_GATEWAY=simulada` en `.env` y reinicia el backend (`npm run dev`). Verifica en `GET /api/salud` el campo `paymentGateway`.
  - **Con `PAYMENT_GATEWAY=stripe` (Stripe Test Mode):** configura `STRIPE_SECRET_KEY=sk_test_...`, `STRIPE_PUBLISHABLE_KEY=pk_test_...` y `STRIPE_CURRENCY=cop`. Para webhooks (`POST /api/webhooks/pagos/stripe`), define `STRIPE_WEBHOOK_SECRET=whsec_...` y reenvía eventos con Stripe CLI (`stripe listen --forward-to localhost:3000/api/webhooks/pagos/stripe`) o un túnel HTTPS (`cloudflared`/`ngrok`). Toda petición sin cabecera `Stripe-Signature` válida responde **HTTP 401**.
  - **Con `PAYMENT_GATEWAY=simulada` (respaldo offline `R-02`):** configura `SIMULATED_GATEWAY_DEFAULT_STATUS=PENDIENTE` y `SIMULATED_GATEWAY_WEBHOOK_SECRET`. El enlace de pago redirige a `/pasarela-simulada` en el frontend (botones **Aprobar**, **Rechazar**, **Dejar pendiente**), o puedes enviar un webhook firmado a `POST /api/webhooks/pagos/simulada` con cabecera `x-simulada-signature` (HMAC-SHA256 de `referenciaExterna|ESTADO`). Sin firma válida responde **HTTP 401**.
- **Cambiar servicio de mensajería en `< 2 min` sin tocar el núcleo:** edita `MESSAGING_PROVIDER=resend` o `MESSAGING_PROVIDER=nodemailer` en `.env` y reinicia el backend (`npm run dev`). Verifica en `GET /api/salud` el campo `messagingProvider`.
  - **Con `MESSAGING_PROVIDER=resend`:** configura `RESEND_API_KEY` y `MAIL_FROM` (usa `onboarding@resend.dev` en cuenta gratuita hacia el correo titular, o un remitente de dominio propio verificado en Resend para enviar a cualquier destinatario).
  - **Con `MESSAGING_PROVIDER=nodemailer`:** configura `SMTP_HOST`, `SMTP_PORT`, `SMTP_SECURE`, `SMTP_USER`, `SMTP_PASS` (contraseña de aplicación en Gmail) y `SMTP_FROM`.

### 7. Verificación de compilación y regla de dependencia (obligatoria en cada PR)
```bash
# Backend: tipos + arquitectura hexagonal (0 violaciones)
cd src/backend
npm run typecheck
npm run arch:check

# Frontend: compilación TypeScript + bundle Vite
cd ../frontend
npm run build
```
`npm run arch:check` debe reportar **`0 violations`** en `src/backend/hexagono/`.
