# Sistema de Boletería — Eventos Culturales de la Universidad

Proyecto final del curso **Arquitectura de Soluciones de Software** (Universidad de Caldas).  
Aplicación web MVP para la gestión y venta en línea de boletas de eventos culturales universitarios (conciertos, obras de teatro y conferencias), diseñada para permitir el **intercambio de pasarela de pago y servicio de mensajería solo por configuración (`.env`) sin modificar el núcleo del negocio**, con persistencia relacional y manejo del tiempo mediante puerto `Reloj`.

> **Estado actual:** Etapa 2 — Iteración 2 (cierre `v1.0`). Arquitectura hexagonal en TypeScript/React/PostgreSQL 16 con puerto `Reloj`, SIA simulado, pasarelas intercambiables (`stripe` / `simulada` según [`ADR-010`](docs/adr/ADR-010-reemplazo-pasarela-principal-stripe.md) y [`ADR-011`](docs/adr/ADR-011-segunda-pasarela-simulada-respaldo.md)) y mensajería intercambiable (`resend` / `nodemailer`) vía `.env`.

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
- **Acta de planeación — Iteración 1:** [docs/ceremonias/iteracion-01/planeacion.md](docs/ceremonias/iteracion-01/planeacion.md)
- **Acta de reunión extraordinaria — Cambio de pasarelas (`ADR-010` / `ADR-011`):** [docs/ceremonias/iteracion-02/cambio-pasarelas.md](docs/ceremonias/iteracion-02/cambio-pasarelas.md)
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

### 6. Intercambio de pasarela y pruebas de webhooks (`RT-02`, `EAC-01`)
- **Cambiar pasarela en `< 2 min` sin tocar el núcleo:** edita `PAYMENT_GATEWAY=stripe` o `PAYMENT_GATEWAY=simulada` en `.env` y reinicia el backend (`npm run dev`). Verifica en `GET /api/salud` el campo `paymentGateway`.
- **Webhook de Stripe (`POST /api/webhooks/pagos/stripe`):**
  1. Configura `STRIPE_SECRET_KEY=sk_test_...` y `STRIPE_WEBHOOK_SECRET=whsec_...` en `.env`.
  2. Reenvía eventos locales con Stripe CLI (`stripe listen --forward-to localhost:3000/api/webhooks/pagos/stripe`) o un túnel HTTPS (`cloudflared`/`ngrok`).
  3. Toda petición sin cabecera `Stripe-Signature` válida es rechazada con **HTTP 401**.
- **Webhook de Pasarela Simulada (`POST /api/webhooks/pagos/simulada`):**
  1. Configura `PAYMENT_GATEWAY=simulada`, `SIMULATED_GATEWAY_DEFAULT_STATUS=PENDIENTE` y `SIMULATED_GATEWAY_WEBHOOK_SECRET` en `.env`.
  2. Envía `{"referenciaExterna":"SIM-...","estado":"APROBADO"}` con cabecera `x-simulada-signature` (HMAC-SHA256 de `referenciaExterna|ESTADO` usando `SIMULATED_GATEWAY_WEBHOOK_SECRET`). Sin firma válida responde **HTTP 401**.

### 7. Verificación de la regla de dependencia (obligatoria en cada PR)
```bash
cd src/backend
npm run typecheck
npm run arch:check
```
Debe reportar **`0 violations`** en `src/backend/hexagono/`.
