# Vista de desarrollo — Estructura interna, puertos y adaptadores

Muestra la organización estática del código del contenedor principal (**API de Boletería**) siguiendo la **Arquitectura Hexagonal (Puertos y Adaptadores)** aceptada en [ADR-001](../adr/ADR-001-estilo-arquitectonico.md) dentro de un **monolito modular** ([ADR-002](../adr/ADR-002-estructura-monolito-modular.md)), garantizando la regla de dependencia y ausencia de ciclos.

---

## 1. Presentación principal

Diagrama C4 Nivel 3 (componentes, puertos, adaptadores y regla de dependencia acíclica):  
[docs/diagramas/03-desarrollo.puml](../diagramas/03-desarrollo.puml)

### Vista de usos entre módulos internos (sin ciclos)
Dentro de `hexagono/aplicacion/`, los cuatro módulos funcionales son independientes entre sí y dependen únicamente de `hexagono/dominio/` y de los contratos definidos en `hexagono/puertos/`:
- `ModuloEventos`, `ModuloReservas`, `ModuloPagosYBoletas` y `ModuloAutenticacion` **no se importan entre sí** (0 dependencias cíclicas); comparten consistencia a través de las entidades de `dominio/` y los puertos de repositorio.
- Cualquier ciclo o import saliente desde `hexagono/` hacia `adaptadores/` es bloqueado automáticamente por `dependency-cruiser` en cada PR.

---

## 2. Catálogo de elementos

### A. Núcleo (`src/backend/hexagono/` — 0 dependencias externas)

| Componente / Paquete | Capa interna | Responsabilidad | Depende de |
| :--- | :--- | :--- | :--- |
| **`dominio/`** | Entidades y políticas | Modela `Evento`, `Localidad`, `Comprador`, `Reserva`, `Pago`, `Boleta`, `Reembolso`, `PoliticaTarifa` y `ErroresDominio` con todas las invariantes de las 10 reglas de negocio. | Solo biblioteca estándar (TypeScript puro). |
| **`puertos/entrada/`** | Puertos conductores | Define las 9 interfaces de casos de uso (`CU-01` a `CU-09`) y sus DTOs de entrada/salida con tipos simples. | Nada externo (solo tipos simples). |
| **`puertos/salida/`** | Puertos conducidos | Define `RepositorioEventos`, `RepositorioReservas`, `RepositorioPagos`, `RepositorioBoletas`, `RepositorioOrganizadores`, `PasarelaPago`, `RegistroPasarelasPago`, `ServicioMensajeria`, `ConsultaSIA`, `Reloj`, `GeneradorQR` y `ServicioAutenticacion`. | Solo `dominio/`. |
| **`ModuloEventos`** | Aplicación | Implementa `GestionarEventoBorrador` (`CU-01`), `PublicarEvento` (`CU-02`), `ConsultarCartelera` (`CU-03`) y `CancelarEvento` (`CU-07`). | `dominio/`, `puertos/entrada/`, `puertos/salida/`. |
| **`ModuloReservas`** | Aplicación | Implementa `ReservarBoletas` (`CU-04`): verifica límite 4 boletas, aplica descuento SIA en máx. 1 boleta/evento, aparta cupo atómicamente por 10 min y respeta cierre de venta. | `dominio/`, `puertos/entrada/`, `puertos/salida/`. |
| **`ModuloPagosYBoletas`** | Aplicación | Implementa `PagarReserva` (`CU-05`) y `ProcesarConfirmacionPago` (`CU-06`): estados de pago sin doble cobro, confirmación tardía con reembolso automático, emisión de boletas con QR y envío de notificación. *(Nota: `ConsultarMisBoletas` `CU-08` queda diferido en el backlog `#12`.)* | `dominio/`, `puertos/entrada/`, `puertos/salida/`. |
| **`ModuloAutenticacion`** | Aplicación | Implementa `AutenticarOrganizador` (`CU-09`). | `dominio/`, `puertos/entrada/`, `puertos/salida/`. |

### B. Adaptadores de entrada (`src/backend/adaptadores/entrada/` — Lado Conductor)

| Componente | Tipo | Responsabilidad | Depende de |
| :--- | :--- | :--- | :--- |
| **`AdaptadorHttp`** | Adaptador entrada | Expone endpoints REST en Express, valida esquemas HTTP, verifica JWT en rutas administrativas y traduce `ErroresDominio` a códigos HTTP (`PA-03`). | `puertos/entrada/`, `ServicioAutenticacion`, Express. |
| **`AdaptadorWebhooks`** | Adaptador entrada | Recibe confirmaciones asíncronas de pasarelas (`/api/webhooks/pagos/:proveedor`), valida firma/referencia e invoca `ProcesarConfirmacionPago`. | `puertos/entrada/`, Express. |
| **`AdaptadorRelojHttp`** | Adaptador entrada | Expone `/api/reloj` para consultar/adelantar la hora **solo cuando `CLOCK_MODE=controllable`** (`ADR-008`). | `RelojControlable`, Express. |
| **`AdaptadorPasarelaSimuladaHttp`** | Adaptador entrada | Expone `POST /api/pasarela-simulada/:referencia/decision` (`rutas-pasarela-simulada.ts`) para que la pantalla de checkout `/pasarela-simulada` registre la decisión del comprador en `AdaptadorPasarelaSimulada` sin alterar directamente el dominio (`ADR-011`, `SUB-20`). | `AdaptadorPasarelaSimulada`, Express. |
| **`ScriptDatosDemo`** | Adaptador entrada (CLI) | Carga organizador de prueba, eventos con localidades, compradores y catálogo SIA simulado (estudiantes y egresados) usando los puertos y repositorios (`RT-05`). | `puertos/entrada/`, `composicion/`. |

### C. Adaptadores de salida (`src/backend/adaptadores/salida/` — Lado Conducido)

| Componente | Puerto que implementa | Responsabilidad | Tecnología |
| :--- | :--- | :--- | :--- |
| **`AdaptadorPostgreSQL`** | Repositorios (`Eventos`, `Reservas`, `Pagos`, `Boletas`, `Organizadores`) | Persistencia relacional, migraciones SQL y transacciones ACID con `SELECT ... FOR UPDATE` para garantizar 0 sobreventas (`EAC-02`). | PostgreSQL 16 + `pg` (`ADR-005`). |
| **`AdaptadorStripeSandbox`** | `PasarelaPago` | Crea sesiones de Checkout en COP (`POST /v1/checkout/sessions`), consulta estado por referencia, valida webhooks `Stripe-Signature` (HMAC-SHA256 sobre `rawBody`) y solicita reembolsos en **Stripe (Test Mode)** (`PAYMENT_GATEWAY=stripe`). Integrado en `IT-06` (`PR #74`) con `0` cambios en `hexagono/`. | API REST Stripe Test Mode + `node:crypto` (`ADR-010`). |
| **`AdaptadorPasarelaSimulada`** | `PasarelaPago` | Segunda pasarela configurable (`PAYMENT_GATEWAY=simulada`) y respaldo operativo offline para pruebas deterministas (`APROBADO`, `RECHAZADO`, `PENDIENTE`, confirmación tardía y reembolso) con webhooks firmados (`x-simulada-signature`). Integrado en `IT-06` (`PR #74`) con `0` cambios en `hexagono/`. | Adaptador local en TypeScript + `node:crypto` (`ADR-011`). |
| **`AdaptadorResend`** | `ServicioMensajeria` | Envía correos con boletas QR, reembolsos y cancelaciones mediante **Resend** (`MESSAGING_PROVIDER=resend`). | API HTTP Resend (`ADR-007`). |
| **`AdaptadorNodemailer`** | `ServicioMensajeria` | Segundo adaptador de notificaciones vía **SMTP / Nodemailer** (`MESSAGING_PROVIDER=nodemailer`), agregado en Iteración 2 (`IT-05`, `PR #48`) con `0` cambios en `hexagono/`. | Nodemailer / SMTP (`ADR-007`). |
| **`AdaptadorSIASimulado`** | `ConsultaSIA` | Consulta documento de comprador en catálogo simulado de estudiantes y egresados cargados por el script demo. | Tabla `sia_personas` en PostgreSQL (`ADR-009`). |
| **`RelojSistema` / `RelojControlable`** | `Reloj` | Provee la hora real o la hora simulada ajustable según `CLOCK_MODE`. | JS `Date` encapsulado (`ADR-008`). |
| **`AdaptadorGeneradorQR`** | `GeneradorQR` | Genera códigos únicos aleatorios (128 bits criptográficos) y la imagen QR PNG (Data URL) de cada boleta. | `node:crypto` + librería `qrcode` (`ADR-007`, `EAC-05`). |
| **`AdaptadorJWT`** | `ServicioAutenticacion` | Verifica contraseñas hasheadas (`scrypt:<salt>:<hash>` con `timingSafeEqual`) y firma/valida tokens JWT (`HS256`) para el organizador. | `node:crypto` nativo (`ADR-009`, ver `specs/009/validacion.md`). |

### D. Composición (`src/backend/configuracion/` y `src/backend/main.ts`)

| Componente | Responsabilidad | Depende de |
| :--- | :--- | :--- |
| **`main.ts` y `configuracion/`** | Único punto autorizado a conocer `hexagono/` y `adaptadores/`. Lee `.env` (`PAYMENT_GATEWAY`, `MESSAGING_PROVIDER`, `CLOCK_MODE`, `DATABASE_URL`, `JWT_SECRET`), instancia los adaptadores elegidos y los inyecta por constructor en los módulos de aplicación. | Todas las capas (raíz de composición). |

---

## 3. Justificación (Drivers y ADRs)

- **`RT-01`, `RT-02`, `EAC-01`, `ADR-001`, `ADR-010` y `ADR-011`:** la separación explícita entre `hexagono/` y `adaptadores/{entrada,salida}` garantiza que reemplazar las pasarelas previas por `AdaptadorStripeSandbox` + `AdaptadorPasarelaSimulada` e integrar `AdaptadorNodemailer` (`IT-05`) no modifique ni una línea del núcleo.
- **`RN-01` y `ADR-002`:** monolito modular con 4 módulos acíclicos, abarcable por 3 desarrolladores en 2 semanas.
- **`EAC-02` y `ADR-005`:** PostgreSQL queda encapsulado en `AdaptadorPostgreSQL`, aplicando `SELECT ... FOR UPDATE` en reservas sin filtrar SQL al dominio.
- **`RT-04` y `ADR-008`:** el puerto `Reloj` aísla el tiempo para demostrar vencimiento y cierre de venta sin esperar.

---

## 4. Comportamiento

- En `CU-04`: `AdaptadorHttp` → `ReservarBoletas` → `ModuloReservas` → `ConsultaSIA` + `Reloj` + `RepositorioEventos`/`RepositorioReservas` (transacción ACID) → `PoliticaTarifa` y `Reserva`.
- En `CU-05`: `AdaptadorHttp` → `PagarReserva` → `ModuloPagosYBoletas` → `PasarelaPago` (activa según `.env`) → si aprueba: `GeneradorQR` + `RepositorioBoletas` + `ServicioMensajeria`.
- En `CU-06` y `CU-07`: `ModuloPagosYBoletas` / `ModuloEventos` consultan `RegistroPasarelasPago` con el `proveedor` guardado en cada `Pago` para reembolsar por el mismo medio original.

---

## 5. Vistas relacionadas

- **[Contexto del sistema (contexto.md)](../contexto.md):** muestra los actores y sistemas externos conectados a los adaptadores de entrada y salida.
- **[Vista lógica (01-logica.md)](01-logica.md):** las entidades del modelo de dominio se implementan en `hexagono/dominio/`.
- **[Vista de procesos (02-procesos.md)](02-procesos.md):** esta vista abre el interior del contenedor `API de Boletería`.
- **[Vista física (04-fisica.md)](04-fisica.md):** define en qué nodos corre cada contenedor (`boleteria-postgres`, `Entorno Node.js 22` y `Servidor Frontend`).
