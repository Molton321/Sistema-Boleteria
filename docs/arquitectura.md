# Documento de arquitectura: Sistema de Boletería para Eventos Culturales de la Universidad

> Versión 1.0 | Estado: Cierre Iteración 2 (entrega `v1.0` — `CU-01` a `CU-07`, `CU-09`, `IT-01` a `IT-07` integrados en `main`)  
> Adaptado de la plantilla **arc42**. Este documento organiza, resume y enlaza los artefactos de `docs/` sin duplicar su contenido.

---

## 1. Introducción y objetivos

Sistema web MVP que digitaliza la gestión y venta de boletería de los eventos culturales universitarios (conciertos, obras de teatro y conferencias) para eliminar filas, evitar sobreventas, aplicar tarifas preferenciales mediante el SIA y garantizar independencia frente a proveedores de pago y mensajería.

- Detalle de objetivos medibles (`OB-01` a `OB-05`), alcance MVP y stakeholders (`ST-01` a `ST-07`): [Documento de visión](vision.md).
- Alineación inicial de decisiones del equipo (`/grill-me`): [Alineación inicial](equipo/alineacion-inicial.md).

---

## 2. Restricciones

Las exigencias arquitectónicas de la guía (estilo justificado, núcleo desacoplado, intercambio de pasarela y mensajería por `.env` sin tocar núcleo, BD relacional, reloj como puerto, interfaz web dual y script demo) junto con las restricciones del equipo de 3 personas en 2 semanas (`RN-01` a `RN-04`) están formalizadas con su origen e impacto en:

- [Restricciones en drivers.md](drivers.md#3-restricciones) y [Restricciones en vision.md](vision.md#5-restricciones).

---

## 3. Contexto del sistema

El marco general del sistema como caja negra, sus actores humanos y sus sistemas externos (con protocolos y responsabilidades) está documentado en:

- [Contexto del sistema (C4 nivel 1)](contexto.md) · [contexto.puml](diagramas/contexto.puml)

Resumen de fronteras externas:
- **Actores humanos:** `Comprador` (estudiante, egresado o público general, sin contraseña) y `Organizador` (autenticado con JWT).
- **Sistemas externos:** `Pasarela de pago` (**Stripe Test Mode** como pasarela principal — `ADR-010` — y **Pasarela Simulada** con pantalla local de checkout `/pasarela-simulada` como segunda pasarela configurable y respaldo operativo — `ADR-011`, integradas en `IT-06`/`SUB-20`), `SIA` (simulado vía `ConsultaSIA`) y `Servicio de mensajería` (**Resend** y **SMTP / Nodemailer**, intercambiables por `.env`, `ADR-007`).

---

## 4. Estrategia de solución

| Driver | Enfoque arquitectónico | ADR |
| :--- | :--- | :--- |
| `RT-01`, `RT-02`, `EAC-01` | Aislar dominio y casos de uso en un hexágono con puertos explícitos de entrada/salida y adaptadores intercambiables por `.env`. | [ADR-001](adr/ADR-001-estilo-arquitectonico.md) |
| `RN-01`, `RN-04`, `EAC-02` | Estructurar el backend como monolito modular con 4 módulos acíclicos y transacciones locales ACID. | [ADR-002](adr/ADR-002-estructura-monolito-modular.md) |
| `RN-01`, `RT-01`, `EAC-04` | Unificar backend y frontend en TypeScript (Node.js + Express en adaptador HTTP; React + Vite en SPA cliente) con `dependency-cruiser`. | [ADR-003](adr/ADR-003-tecnologia-backend-typescript.md), [ADR-004](adr/ADR-004-tecnologia-frontend-react-vite.md) |
| `RT-03`, `EAC-02`, `RT-05` | Persistir en PostgreSQL (Docker Compose) usando bloqueo pesimista `SELECT ... FOR UPDATE` en reservas. | [ADR-005](adr/ADR-005-persistencia-postgresql.md) |
| `RT-02`, `RT-06`, `RN-04`, `EAC-03` | Puerto `PasarelaPago` + `RegistroPasarelasPago` guardando el proveedor original en cada `Pago` para reembolsos por el mismo medio; **Stripe Test Mode** como principal y **Pasarela Simulada** como segunda pasarela y respaldo. | [ADR-010](adr/ADR-010-reemplazo-pasarela-principal-stripe.md), [ADR-011](adr/ADR-011-segunda-pasarela-simulada-respaldo.md) *(reemplazan [ADR-006](adr/ADR-006-integracion-pasarelas-pago.md))* |
| `RT-02`, `RT-06`, `EAC-01` | Puerto `ServicioMensajeria` desacoplado de `GeneradorQR`, iniciando con Resend y extendiendo con **SMTP / Nodemailer** en Iteración 2. | [ADR-007](adr/ADR-007-servicio-mensajeria-notificaciones.md) |
| `RT-04`, `EAC-03`, `PA-04` | Puerto `Reloj` con `RelojSistema` y `RelojControlable` elegidos por `CLOCK_MODE`, más barra de control en la UI. | [ADR-008](adr/ADR-008-reloj-como-puerto.md) |
| `RN-02`, `EAC-05`, `PA-02` | Comprador sin contraseña, Organizador con login simple JWT y puerto `ConsultaSIA` con adaptador simulado. | [ADR-009](adr/ADR-009-acceso-actores-y-sia-simulado.md) |

---

## 5. Vistas (4+1)

- **Contexto del sistema (C4 nivel 1):** [contexto.md](contexto.md) · [diagramas/contexto.puml](diagramas/contexto.puml)
- **Vista lógica (UML modelo de dominio):** [vistas/01-logica.md](vistas/01-logica.md) · [diagramas/01-logica.puml](diagramas/01-logica.puml)
- **Vista de procesos (C4 nivel 2 contenedores):** [vistas/02-procesos.md](vistas/02-procesos.md) · [diagramas/02-procesos.puml](diagramas/02-procesos.puml)
- **Vista de desarrollo (C4 nivel 3 componentes y capas):** [vistas/03-desarrollo.md](vistas/03-desarrollo.md) · [diagramas/03-desarrollo.puml](diagramas/03-desarrollo.puml)
- **Vista física (C4 despliegue):** [vistas/04-fisica.md](vistas/04-fisica.md) · [diagramas/04-fisica.puml](diagramas/04-fisica.puml)
- **Escenarios (+1):** Tabla en [drivers.md sección 6](drivers.md#6-escenarios-1) · Diagramas de secuencia arquitectónicos:
  - `ESC-01` (`CU-04`): [cu04-reservar-boletas.puml](diagramas/secuencias/cu04-reservar-boletas.puml)
  - `ESC-02` (`CU-05`): [cu05-pagar-reserva-boletas.puml](diagramas/secuencias/cu05-pagar-reserva-boletas.puml)
  - `ESC-03` (`CU-06`): [cu06-confirmacion-tardia.puml](diagramas/secuencias/cu06-confirmacion-tardia.puml)
  - `ESC-04` (`CU-07`): [cu07-cancelar-evento.puml](diagramas/secuencias/cu07-cancelar-evento.puml)

### Matriz de cobertura (drivers y ADRs por vista)

Ninguna fila está vacía: cada driver relevante y cada ADR (`ADR-001` a `ADR-011`) se refleja en al menos una vista documentada.

| Driver o ADR | Contexto (marco) | Lógica | Procesos | Desarrollo | Física | Secuencias (+1) |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: |
| `CU-04` a `CU-07` (casos de uso primarios) | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ (`ESC-01`–`04`) |
| `EAC-01` (intercambio sin tocar núcleo) | ✓ | | ✓ | ✓ | ✓ | ✓ (`ESC-02`, `04`) |
| `EAC-02` (0 sobreventas concurrentes) | | ✓ | ✓ | ✓ | ✓ | ✓ (`ESC-01`) |
| `EAC-03` (confirmación tardía y reembolso) | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ (`ESC-03`, `04`) |
| `EAC-04` (desempeño < 2 s) | | | ✓ | ✓ | ✓ | ✓ (`ESC-01`) |
| `EAC-05` (JWT organizador y QR aleatorio) | ✓ | ✓ | ✓ | ✓ | | ✓ (`ESC-02`, `04`) |
| `RT-01` y `RT-02` (Hexagonal y `.env`) | ✓ | | ✓ | ✓ | ✓ | ✓ (`ESC-02`, `04`) |
| `RT-03` (PostgreSQL relacional) | | | ✓ | ✓ | ✓ | ✓ (`ESC-01`–`04`) |
| `RT-04` (Reloj como puerto) | | ✓ | ✓ | ✓ | ✓ | ✓ (`ESC-01`–`04`) |
| `RT-05` y `RT-06` (Web, Demo, Stripe/Simulada, Resend/SMTP) | ✓ | | ✓ | ✓ | ✓ | ✓ (`ESC-02`–`04`) |
| `RN-01` a `RN-04` (equipo, reglas, SDD, MVP) | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ (`ESC-01`–`04`) |
| `ADR-001` (Arquitectura Hexagonal) | ✓ | | ✓ | ✓ | | ✓ (`ESC-01`–`04`) |
| `ADR-002` (Monolito modular) | | | ✓ | ✓ | ✓ | |
| `ADR-003` (Backend TypeScript + Express) | | | ✓ | ✓ | ✓ | |
| `ADR-004` (Frontend React + Vite + TS) | | | ✓ | ✓ | ✓ | ✓ (`ESC-01`, `02`, `04`) |
| `ADR-005` (PostgreSQL 16 Docker + `FOR UPDATE`) | | | ✓ | ✓ | ✓ | ✓ (`ESC-01`–`04`) |
| `ADR-006` *(Reemplazado por `ADR-010` y `ADR-011`)* — Puertos `PasarelaPago` + `RegistroPasarelasPago` | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ (`ESC-02`–`04`) |
| `ADR-007` (`ServicioMensajeria` + `GeneradorQR`) | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ (`ESC-02`–`04`) |
| `ADR-008` (Puerto `Reloj` + barra UI) | | ✓ | ✓ | ✓ | ✓ | ✓ (`ESC-01`–`04`) |
| `ADR-009` (Acceso por actor + `ConsultaSIA` simulado) | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ (`ESC-01`, `04`) |
| `ADR-010` (Stripe Test Mode como pasarela principal) | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ (`ESC-02`–`04`) |
| `ADR-011` (Pasarela Simulada como 2.ª pasarela y respaldo) | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ (`ESC-02`–`04`) |

### Recorrido de validación de los escenarios (+1)

Cada escenario arquitectónico recorre de extremo a extremo las cuatro vistas y el contexto sin dejar elementos huérfanos:

| Escenario | Contexto (actor / externo) | Vista lógica (entidades) | Vista de procesos (contenedores) | Vista de desarrollo (componentes y puertos) | Vista física (nodos y red) |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **ESC-01** (`CU-04`) | `Comprador` → `Sistema` → `SIA` | `Evento`, `Localidad`, `Comprador`, `PoliticaTarifa`, `Reserva` | `Interfaz Web` → `API de Boletería` → `SIA` + `Base de datos PostgreSQL` | `AdaptadorHttp` → `ReservarBoletas` → `ModuloReservas` → `ConsultaSIA`, `Reloj`, `AdaptadorPostgreSQL` (`FOR UPDATE`) | `Navegador` → `Entorno Node.js 22 (:3000)` → `boleteria-postgres (:5432)` |
| **ESC-02** (`CU-05`) | `Comprador` → `Sistema` → `Pasarela de pago` + `Servicio de mensajería` | `Reserva`, `Pago`, `Boleta` | `Interfaz Web` → `API de Boletería` → `Base de datos PostgreSQL` + `Pasarela de pago` + `Servicio de mensajería` | `AdaptadorHttp` → `PagarReserva` → `ModuloPagosYBoletas` → `PasarelaPago`, `GeneradorQR`, `ServicioMensajeria` (por `.env`) | `Navegador` → `Entorno Node.js 22 (:3000)` → `boleteria-postgres (:5432)` + `Internet (HTTPS :443)` |
| **ESC-03** (`CU-06`) | `Pasarela de pago` → `Sistema` → `Servicio de mensajería` → `Comprador` | `Pago`, `Reserva`, `Localidad`, `Boleta` / `Reembolso` | `Pasarela de pago` → `API de Boletería` → `Base de datos PostgreSQL` + `Pasarela de pago` + `Servicio de mensajería` | `AdaptadorWebhooks` → `ProcesarConfirmacionPago` → `ModuloPagosYBoletas` → `Reloj`, `RegistroPasarelasPago`, `ServicioMensajeria` | `Internet (HTTPS :443)` → `Túnel HTTPS local / Stripe CLI` → `Entorno Node.js 22 (:3000)` → `boleteria-postgres (:5432)` |
| **ESC-04** (`CU-07`) | `Organizador` → `Sistema` → `Pasarela de pago` + `Servicio de mensajería` → `Comprador` | `Organizador`, `Evento`, `Reserva`, `Pago`, `Reembolso` | `Interfaz Web` → `API de Boletería` → `Base de datos PostgreSQL` + `Pasarela de pago` + `Servicio de mensajería` | `AdaptadorHttp` (JWT) → `CancelarEvento` → `ModuloEventos` → `RegistroPasarelasPago`, `ServicioMensajeria`, `AdaptadorPostgreSQL` | `Navegador` → `Entorno Node.js 22 (:3000)` → `boleteria-postgres (:5432)` + `Internet (HTTPS :443)` |

---

## 6. Conceptos transversales

| Concepto (`PA`) | Cómo se resuelve | Dónde se ve |
| :--- | :--- | :--- |
| **PA-01** Estructura y aislamiento | Arquitectura Hexagonal en monolito modular verificada con `dependency-cruiser` en cada PR. | `ADR-001`, `ADR-002`, [03-desarrollo.md](vistas/03-desarrollo.md), `AGENTS.md` |
| **PA-02** Acceso por actor | Comprador sin contraseña; Organizador con login + JWT verificado por middleware HTTP y puerto `ServicioAutenticacion`. | `ADR-009`, `CU-09`, `AdaptadorHttp` |
| **PA-03** Manejo de errores | Jerarquía `ErrorDominio` en `hexagono/dominio/errores` traducida centralmente por middleware en `AdaptadorHttp` (400/401/404/409/422/502). | [03-desarrollo.md](vistas/03-desarrollo.md), `AGENTS.md` |
| **PA-04** Tiempo determinista | Todo cálculo temporal usa `reloj.ahora()` del puerto `Reloj`; nunca `new Date()` ni `NOW()` en lógica de negocio. | `ADR-008`, `RelojSistema`, `RelojControlable` |
| **PA-05** Configuración externa | Lectura centralizada de `.env` en `src/backend/configuracion/` para seleccionar pasarela, mensajería y modo de reloj sin editar código. | `ADR-006`, `ADR-010`, `ADR-011`, `ADR-007`, `ADR-008`, `main.ts` |
| **PA-06** Datos demo y trazabilidad | Script CLI (`ScriptDatosDemo`) idempotente y logs estructurados de eventos críticos (reservas, pagos, webhooks, reembolsos y envíos). | `RT-05`, `README.md`, `AdaptadorHttp` |

---

## 7. Decisiones de diseño (Índice de ADR)

| ADR | Decisión | Estado | Drivers |
| :--- | :--- | :--- | :--- |
| [ADR-001](adr/ADR-001-estilo-arquitectonico.md) | Arquitectura Hexagonal (Puertos y Adaptadores) vs. Clean Architecture | Aceptado | `RT-01`, `RT-02`, `RT-04`, `EAC-01`, `PA-01` |
| [ADR-002](adr/ADR-002-estructura-monolito-modular.md) | Backend como monolito modular | Aceptado | `RN-01`, `RN-04`, `EAC-02`, `RT-05`, `PA-01` |
| [ADR-003](adr/ADR-003-tecnologia-backend-typescript.md) | Backend en TypeScript + Node.js + Express + `dependency-cruiser` | Aceptado | `RN-01`, `RT-01`, `EAC-01`, `EAC-04`, `RT-06` |
| [ADR-004](adr/ADR-004-tecnologia-frontend-react-vite.md) | Frontend SPA en React + Vite + TypeScript | Aceptado | `RT-01`, `RT-05`, `RN-01`, `RN-04` |
| [ADR-005](adr/ADR-005-persistencia-postgresql.md) | Persistencia relacional en PostgreSQL 16 (Docker Compose) + `pg` | Aceptado | `RT-03`, `EAC-02`, `EAC-04`, `RT-05`, `RN-04` |
| [ADR-006](adr/ADR-006-integracion-pasarelas-pago.md) | Puerto `PasarelaPago` + `RegistroPasarelasPago`; ePayco Sandbox (Iter. 1) y 2da pasarela: Wompi Sandbox (Iter. 2) | Reemplazado por `ADR-010` y `ADR-011` | `RT-02`, `RT-06`, `EAC-01`, `EAC-03`, `PA-05` |
| [ADR-007](adr/ADR-007-servicio-mensajeria-notificaciones.md) | Puerto `ServicioMensajeria` + `GeneradorQR`; Resend (Iter. 1) y 2do adaptador: **SMTP / Nodemailer** (Iter. 2) | Aceptado | `RT-02`, `RT-06`, `EAC-01`, `EAC-03`, `PA-05` |
| [ADR-008](adr/ADR-008-reloj-como-puerto.md) | Puerto `Reloj` con `RelojSistema` y `RelojControlable` + barra UI | Aceptado | `RT-04`, `EAC-03`, `PA-04`, `PA-05` |
| [ADR-009](adr/ADR-009-acceso-actores-y-sia-simulado.md) | Comprador sin contraseña, Organizador JWT y puerto `ConsultaSIA` simulado | Aceptado | `RN-02`, `RT-01`, `RT-05`, `EAC-05`, `PA-02` |
| [ADR-010](adr/ADR-010-reemplazo-pasarela-principal-stripe.md) | Adoptar **Stripe (Test Mode)** (`PAYMENT_GATEWAY=stripe`) como pasarela principal por bloqueo de datos de negocio en ePayco/Wompi | Aceptado | `RT-02`, `RT-06`, `RN-04`, `EAC-01`, `EAC-03`, `PA-05` |
| [ADR-011](adr/ADR-011-segunda-pasarela-simulada-respaldo.md) | Adoptar **Pasarela Simulada** (`PAYMENT_GATEWAY=simulada`, implementada por Milton) como 2.ª pasarela configurable y respaldo operativo | Aceptado | `RT-02`, `RT-06`, `RN-04`, `EAC-01`, `EAC-03`, `PA-05` |

---

## 8. Requisitos de calidad (Puente con SDD)

| EAC | Atributo (ISO/IEC 25010:2023) | Prioridad | ADR | Se verifica en |
| :--- | :--- | :--- | :--- | :--- |
| **EAC-01** | Mantenibilidad (modularidad y modificabilidad) | Alta *(Atender primero)* | `ADR-001`, `ADR-010`, `ADR-011`, `ADR-007` | [specs/005](../specs/005-pagar-reserva-boletas/spec.md) + `IT-04` (`#47`), `IT-05` (`#48`) e `IT-06` (`#74`) — `0` cambios en `hexagono/` |
| **EAC-02** | Fiabilidad y Seguridad (integridad de cupos) | Alta *(Atender primero)* | `ADR-002`, `ADR-005` | [specs/004](../specs/004-reservar-boletas/spec.md) (escenario de cupo concurrente: 20 solicitudes sobre 4 cupos → `0` sobreventas) |
| **EAC-03** | Fiabilidad (tolerancia a fallos en confirmación tardía) | Alta *(Atender primero)* | `ADR-010`, `ADR-011`, `ADR-007`, `ADR-008` | [specs/006](../specs/006-confirmacion-tardia/spec.md) y [specs/007](../specs/007-cancelar-evento/spec.md) |
| **EAC-04** | Eficiencia de desempeño (comportamiento temporal) | Alta *(Hacer ya)* | `ADR-003`, `ADR-005` | [specs/003](../specs/003-consultar-cartelera/spec.md) y [specs/004](../specs/004-reservar-boletas/spec.md) |
| **EAC-05** | Seguridad (autenticidad e integridad) | Alta *(Hacer ya)* | `ADR-009`, `ADR-003` | [specs/009](../specs/009-autenticar-organizador/spec.md) y [specs/005](../specs/005-pagar-reserva-boletas/spec.md) |

---

## 9. Riesgos y deuda técnica

| ID | Riesgo o deuda técnica | Origen | Impacto | Respuesta / Mitigación |
| :--- | :--- | :--- | :--- | :--- |
| **R-01** | Desbordamiento de alcance en equipo de 3 personas en 2 semanas. | `RN-01`, `vision.md` | Entregas incompletas en Iteración 1 o 2. | Control estricto de alcance MVP, matriz de priorización y sub-issues <= 4 h. |
| **R-02** | Bloqueo comercial en pasarelas locales (ePayco/Wompi por falta de datos de negocio) o falla de red/webhooks en **Stripe Test Mode** durante la sustentación. | `ADR-010`, `ADR-011`, `RT-06`, `RN-04` | Imposibilidad de operar cuentas sandbox reales o fallo en demostración en vivo de pagos/reembolsos. | **Mitigado y cerrado en `v1.0` (`PR #52`, `PR #74`, `PR #76`):** Se reemplazaron ePayco/Wompi por **Stripe Test Mode** (`PAYMENT_GATEWAY=stripe`, `ADR-010`) y **Pasarela Simulada** (`PAYMENT_GATEWAY=simulada`, `ADR-011`, con pantalla `/pasarela-simulada`) como 2.ª pasarela intercambiable y respaldo operativo offline en `< 2 min` vía `.env`, verificando **`0` cambios en `src/backend/hexagono/`**. |
| **R-03** | Restricción de destinatarios en cuenta gratuita de Resend sin dominio propio. | `ADR-007`, `RN-04` | Correos rechazados hacia direcciones no autorizadas en demostración. | **Mitigado y cerrado en `v1.0` (`PR #48`):** 2.º proveedor integrado = **SMTP / Nodemailer** (`MESSAGING_PROVIDER=nodemailer`) con **`0` cambios en `src/backend/hexagono/`**, manteniendo además correos autorizados en `ScriptDatosDemo` para Resend. |
| **R-04** | Violación accidental de la regla de dependencia por generación asistida con IA. | `RT-01`, `ADR-001` | Penalización directa del 30 % de arquitectura en código. | Verificación automática con `dependency-cruiser` (`72` módulos, `204` dependencias, `0` violaciones) y `grep` en CI en cada PR. |
| **DT-01** | Sin cola de mensajes ni worker asíncrono dedicado para reintentos de notificaciones (`Resend`/`Nodemailer`). | Alcance MVP (`RN-01`, `RN-04`) | Si el servicio de correo falla momentáneamente, la notificación queda registrada en log para reenvío manual sin revertir boletas ni reembolsos. | Aceptada conscientemente para el MVP; el puerto `ServicioMensajeria` permite introducir una cola sin tocar el núcleo. |
| **DT-02** | Consulta web posterior de boletas del comprador (`CU-08`, Issue `#12`) no construida en `v1.0` y diseñada sin contraseña ni OTP (`RNeg-03`). | Regla `RNeg-03` (`ADR-009`) y capacidad `RN-01` | El comprador recibe sus boletas QR en pantalla (con descarga PNG) y por correo en `CU-05`, pero no tiene una pantalla separada de historial por documento + correo en `v1.0`. | Aceptada por priorización (`drivers.md` §5: *hacer si sobra tiempo*); el esquema de BD (`boletas`) y los puertos permiten agregar `CU-08` (y un código temporal por correo si pasa a producción) sin cambiar el dominio. |
| **DT-03** | No se exigen pruebas unitarias automatizadas en el alcance del curso (validación escenario por escenario en `validacion.md`). | Guía del proyecto (`RN-03`) | Detección manual de regresiones funcionales entre iteraciones. | Mitigada mediante `validacion.md` exhaustivo en los 8 casos de uso construidos y verificación automatizada de compilación/dependencias (`dependency-cruiser`) en GitHub Actions. |
| **DT-04** | Validación de vencimiento de reservas ejecutada de forma perezosa (*lazy*) al consultar cupos/pagar usando `reloj.ahora()`, sin demonio/cron en segundo plano. | Alcance MVP (`ADR-008`) | El estado en BD puede figurar `VIGENTE` aunque ya haya expirado hasta la próxima consulta/operación que la marque `VENCIDA` (el cupo disponible sí se calcula siempre con exactitud usando `fecha_vencimiento > ahora`). | Aceptada por simplicidad MVP y compatibilidad inmediata con `RelojControlable`. |
| **DT-05** | Registro de fallos con `console.error(...)` directamente dentro de los servicios de aplicación (`ServicioPagarReserva`, `ServicioProcesarConfirmacionPago`, `ServicioCancelarEvento`). | Alcance MVP (`DT-01`, `PA-06`) | Acoplamiento leve de 5 llamadas de logging a la salida estándar del runtime en `hexagono/aplicacion/` en lugar de un puerto `RegistradorEventos` (`Logger`). No importa librerías externas ni rompe `dependency-cruiser`. | Aceptada para `v1.0`; en una evolución futura basta introducir un puerto de salida `RegistradorEventos` e inyectarlo desde `main.ts`. |
| **DT-06** | Las filas de `boletas` permanecen persistidas sin columna explícita de estado (`VALIDA`/`ANULADA`) tras cancelar un evento (`CU-07`). | Alcance MVP (`vision.md` §3, `CU-07`) | Al cancelar un evento, `eventos.estado` pasa a `CANCELADO`, las reservas vigentes pasan a `ANULADA` y los pagos aprobados pasan a `REEMBOLSADO` con su fila en `reembolsos`, pero `boletas` no marca un estado de anulación individual. | Aceptada en `v1.0` porque el escáner/control de acceso físico en puerta está fuera del alcance MVP; si se implementa control en puerta, deberá validar `eventos.estado = 'PUBLICADO'` o añadir columna `estado` en `boletas`. |
| **DT-07** | `POST /api/pagos/confirmar` (verificación activa y retorno de `/pasarela-simulada`) delega a `CU-05` (`ServicioPagarReserva`), mientras `CU-06` atiende webhooks (`POST /api/webhooks/pagos/:proveedor`); `GET /api/pagos/:id/estado` no adjunta el detalle de `Reembolso` y `PagoYBoletas.tsx` conserva el parámetro residual `ref_payco`. | Integración paralela (`CU-05`, `CU-06`, `SUB-20`) | Una confirmación tardía (`> 10 min`) se procesa y reembolsa automáticamente vía webhook firmado (`ESC-03`), pero si se invoca manualmente por `POST /api/pagos/confirmar` responde HTTP `422` indicando usar el flujo tardío. | Aceptada en `v1.0` porque `ESC-03` y `specs/006` especifican el canal de webhook; unificar `POST /api/pagos/confirmar` hacia `ProcesarConfirmacionPago` y limpiar `ref_payco` solo requiere editar adaptadores HTTP/UI sin tocar `hexagono/`. |
| **DT-08** | Estado de transacciones de `AdaptadorPasarelaSimulada` almacenado en memoria (`Map`) dentro del proceso Node.js. | `ADR-011` (respaldo simulado) | Si se reinicia el backend entre `iniciarCobro` y `consultarEstado`, la referencia simulada no persiste en disco y recurre a `SIMULATED_GATEWAY_DEFAULT_STATUS`. | Aceptada por alcance MVP del adaptador simulado; las entidades de negocio (`reservas`, `pagos`, `boletas`, `reembolsos`) sí persisten íntegramente en PostgreSQL 16. |
| **DT-09** | Regla `modulos-aplicacion-sin-dependencias-cruzadas` en `.dependency-cruiser.cjs` configurada con patrón de subcarpetas (`^hexagono/aplicacion/([^/]+)/`) mientras los 7 servicios viven en plano (`hexagono/aplicacion/servicio-*.ts`). | Configuración inicial (`IT-01`) vs. estructura plana | La regla de subcarpetas no evalúa archivos planos en `aplicacion/` (verificado manualmente con `grep`: `0` imports cruzados reales entre servicios, cumpliendo `ADR-002`). | Aceptada en `v1.0` para no alterar configuración de reglas tras los merges finales; en un siguiente ciclo basta ajustar la regex a archivos planos en `hexagono/aplicacion/`. |

---

## 10. Glosario (lenguaje ubicuo)

Todo el equipo, los archivos de `specs/` y el agente de IA deben usar exactamente estos términos y sus equivalentes en código (si aparecen sinónimos como `Ticket` o `Peticion` en vez de `Boleta` o `Reserva`, el glosario no se respetó):

| Término del dominio | Definición | Nombre en el código |
| :--- | :--- | :--- |
| **Organizador** | Usuario administrativo de la universidad que gestiona eventos culturales. | `Organizador` |
| **Evento** | Actividad cultural (concierto, teatro, conferencia) con fecha, hora, lugar y localidades. | `Evento` |
| **Estado del evento** | Ciclo de vida: `BORRADOR`, `PUBLICADO` o `CANCELADO`. | `EstadoEvento` |
| **Localidad** | Zona del escenario con aforo propio y precio entero en COP. | `Localidad` |
| **Cupo disponible** | `aforo - boletas pagadas - boletas en reservas vigentes` evaluado en `reloj.ahora()`. | `cupoDisponible` |
| **Comprador** | Persona identificada por documento, correo y celular (sin contraseña). | `Comprador` |
| **Tipo de público** | Categoría devuelta por el SIA: `ESTUDIANTE` (50 %), `EGRESADO` (30 %) o `PUBLICO_GENERAL` (0 %). | `TipoPublico` |
| **Política de tarifa** | Regla que calcula descuento SIA (máx. 50 % si es estudiante y egresado) solo a 1 boleta por evento por comprador. | `PoliticaTarifa` |
| **Reserva** | Apartado temporal de 1 a 4 boletas en 1 evento y 1 localidad por 10 minutos. | `Reserva` |
| **Estado de la reserva** | Ciclo de vida: `VIGENTE`, `CONFIRMADA`, `VENCIDA` o `ANULADA`. | `EstadoReserva` |
| **Pago** | Transacción electrónica con referencia externa y proveedor registrado. | `Pago` |
| **Estado del pago** | Resultado: `PENDIENTE`, `APROBADO`, `RECHAZADO` o `REEMBOLSADO`. | `EstadoPago` |
| **Boleta** | Entrada emitida por cada cupo pagado, con código único aleatorio no consecutivo e imagen QR. | `Boleta` |
| **Reembolso** | Devolución por el mismo medio de pago ante confirmación tardía sin cupo/fuera de hora o cancelación de evento. | `Reembolso` |
| **Reloj** | Puerto que abstrae el tiempo actual (`RelojSistema` o `RelojControlable`). | `Reloj` |
| **SIA** | Sistema de Información Académica consultado por documento mediante puerto `ConsultaSIA`. | `ConsultaSIA` |
| **Pasarela de pago** | Puerto externo de cobro, verificación y reembolso intercambiable por `.env`. | `PasarelaPago` |
| **Servicio de mensajería** | Puerto externo de envío de boletas QR y avisos de reembolso/cancelación intercambiable por `.env`. | `ServicioMensajeria` |
