# Vista de procesos — Contenedores e interacción en ejecución (C4 Nivel 2)

Muestra qué unidades ejecutables y almacenes de datos existen mientras el **Sistema de Boletería Cultural** está en marcha, qué responsabilidad cumple cada contenedor y mediante qué protocolos e interacciones se garantiza el desempeño (`EAC-04`), la integridad concurrente de cupos (`EAC-02`) y la tolerancia a confirmaciones tardías (`EAC-03`).

---

## 1. Presentación principal

Diagrama C4 Nivel 2 (Contenedores):  
[docs/diagramas/02-procesos.puml](../diagramas/02-procesos.puml)

> **Convención de lectura:** En C4 Nivel 2, un *contenedor* es cualquier proceso ejecutable o almacén de datos independiente que debe estar en marcha (o ejecutarse por separado) para que el sistema funcione. El diagrama abre la caja negra `Sistema de Boletería Cultural` definida en [contexto.md](../contexto.md).

---

## 2. Catálogo de elementos

| Elemento | Responsabilidad | Tecnología | Se comunica con |
| :--- | :--- | :--- | :--- |
| **Interfaz Web** | Presenta las pantallas de `Comprador` (cartelera, formulario de reserva, pago y boletas QR), de `Organizador` (login, gestión, publicación y cancelación de eventos) y la barra de control del reloj cuando `CLOCK_MODE=controllable`. No duplica reglas de negocio (`ADR-004`). | React + Vite + TypeScript (SPA) | `API de Boletería` (`HTTPS / JSON` con `Bearer JWT` en rutas administrativas). |
| **API de Boletería** | Proceso backend principal estructurado como monolito modular hexagonal (`ADR-001`, `ADR-002`). Ejecuta todas las reglas de negocio, valida JWT del organizador (`EAC-05`), evalúa vigencias vía puerto `Reloj` (`ADR-008`), coordina transacciones atómicas de cupo (`EAC-02`), genera códigos QR (`ADR-007`), recibe webhooks de pago y selecciona adaptadores externos por `.env` (`PA-05`). | Node.js 22 + TypeScript + Express (`ADR-003`) | `Interfaz Web` (HTTP REST), `Base de datos PostgreSQL` (`SQL / TCP` con `pg`), `SIA` (puerto `ConsultaSIA`), `Pasarela de pago` (`HTTPS / API REST` y `Webhook`) y `Servicio de mensajería` (`HTTPS / API REST` o `SMTP`). |
| **ScriptDatosDemo** | Proceso CLI independiente e idempotente que precarga el organizador inicial (hash `scrypt`), eventos en borrador y publicados con sus localidades, compradores de prueba y catálogo SIA simulado (estudiantes y egresados) para pruebas y demostración (`RT-05`, `PA-06`). | Node.js + TypeScript (CLI `npm run seed`) | `Base de datos PostgreSQL` (`SQL / TCP`). |
| **Base de datos PostgreSQL** | Almacén relacional único y transaccional (ACID) para `organizadores`, `eventos`, `localidades`, `reservas`, `pagos`, `boletas`, `reembolsos` y `sia_personas`. Soporta bloqueo pesimista por fila (`SELECT ... FOR UPDATE`) e índices para consultas < 2 s (`ADR-005`, `EAC-02`, `EAC-04`). | PostgreSQL 16 (`postgres:16-alpine`) | `API de Boletería` (`SQL / TCP`) y `ScriptDatosDemo` (`SQL / TCP`). |
| **SIA** *(externo)* | Provee la clasificación `ESTUDIANTE`, `EGRESADO` o `PUBLICO_GENERAL` según documento. En MVP es atendido por `AdaptadorSIASimulado` consultando `sia_personas` (`ADR-009`), manteniendo la frontera desacoplada para futura integración REST. | Simulado vía `ConsultaSIA` en MVP | `API de Boletería` (consulta síncrona). |
| **Pasarela de pago** *(externo)* | Crea cobros, responde estados (`APROBADO`, `RECHAZADO`, `PENDIENTE`), entrega confirmaciones asíncronas vía webhook y procesa reembolsos (`ADR-010`, `ADR-011`). | **Stripe Test Mode** (`ADR-010`) / **Pasarela Simulada** como 2.ª pasarela y respaldo (`ADR-011`) | `API de Boletería` (`HTTPS / API REST` y `HTTPS / Webhook`, o adaptador local si `PAYMENT_GATEWAY=simulada`). |
| **Servicio de mensajería** *(externo)* | Entrega al comprador correos con boletas QR y avisos de reembolso o cancelación (`ADR-007`). | Resend / **SMTP / Nodemailer** (`IT-05`) | `API de Boletería` (`HTTPS / API REST` o `SMTP`) y `Comprador` (correo). |

---

## 3. Justificación (Drivers y ADRs)

- **`RN-01`, `RN-04` y `ADR-002`:** Una única `API de Boletería` como monolito modular evita la complejidad operativa de microservicios, brokers y workers para un equipo de 3 personas en 2 semanas, manteniendo transacciones ACID locales (`DT-01`).
- **`EAC-02`, `RT-03` y `ADR-005`:** Centralizar la persistencia en `Base de datos PostgreSQL` permite serializar reservas concurrentes sobre una misma localidad con `SELECT ... FOR UPDATE`, logrando 0 sobreventas.
- **`EAC-04` y `ADR-003`:** Mantener la consulta al `SIA` fuera del bloqueo SQL y usar consultas indexadas en PostgreSQL mantiene las respuestas de cartelera y reserva por debajo de 2 segundos.
- **`RT-01`, `RT-02`, `EAC-01`, `ADR-001`, `ADR-010`, `ADR-011` y `ADR-007`:** Solo `API de Boletería` (mediante sus adaptadores de salida elegidos por `.env`) habla con `Pasarela de pago`, `Servicio de mensajería`, `SIA` y `Base de datos PostgreSQL`; la `Interfaz Web` (`ADR-004`) jamás accede directamente a proveedores ni a la BD.
- **`RT-04`, `EAC-03` y `ADR-008`:** La expiración a 10 minutos y el cierre de venta se evalúan perezosamente en `API de Boletería` usando `reloj.ahora()` (`DT-04`), eliminando procesos *cron* externos y permitiendo demostrar confirmaciones tardías en vivo con `RelojControlable`.

---

## 4. Comportamiento

Los cuatro diagramas de secuencia arquitectónicos (`+1`) recorren estos mismos contenedores con sus flujos principales, alternos y fallos:
- **`ESC-01` ([cu04-reservar-boletas.puml](../diagramas/secuencias/cu04-reservar-boletas.puml)):** `Comprador` → `Interfaz Web` → `API de Boletería` → `SIA` + `Base de datos PostgreSQL` (`BEGIN` + `SELECT ... FOR UPDATE`), validando `EAC-02` y `EAC-04`.
- **`ESC-02` ([cu05-pagar-reserva-boletas.puml](../diagramas/secuencias/cu05-pagar-reserva-boletas.puml)):** `Comprador` → `Interfaz Web` → `API de Boletería` → `Pasarela de pago` → `Base de datos PostgreSQL` + `Servicio de mensajería`, validando `EAC-01` y `EAC-05`.
- **`ESC-03` ([cu06-confirmacion-tardia.puml](../diagramas/secuencias/cu06-confirmacion-tardia.puml)):** `Pasarela de pago` (webhook) → `API de Boletería` → `Base de datos PostgreSQL` → `Pasarela de pago` (reembolso) + `Servicio de mensajería`, validando `EAC-03` y `ADR-008`.
- **`ESC-04` ([cu07-cancelar-evento.puml](../diagramas/secuencias/cu07-cancelar-evento.puml)):** `Organizador` → `Interfaz Web` → `API de Boletería` (JWT) → `Base de datos PostgreSQL` → bucle de reembolsos en `Pasarela de pago` (proveedor original) y notificaciones en `Servicio de mensajería`, validando `EAC-05`, `ADR-010` y `ADR-011`.

---

## 5. Vistas relacionadas

- **[Contexto del sistema (contexto.md)](../contexto.md):** vista de nivel superior de la que provienen los actores y sistemas externos.
- **[Vista de desarrollo (03-desarrollo.md)](03-desarrollo.md):** abre el interior del contenedor `API de Boletería` mostrando `hexagono/`, puertos y adaptadores.
- **[Vista lógica (01-logica.md)](01-logica.md):** entidades de negocio que se persisten en `Base de datos PostgreSQL`.
- **[Vista física (04-fisica.md)](04-fisica.md):** nodos de ejecución, Docker Compose, puertos TCP y protocolos de red donde corre cada contenedor.
