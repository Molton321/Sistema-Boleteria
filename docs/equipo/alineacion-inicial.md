# Registro de alineación inicial y decisiones de diseño (`/grill-me`)

> **Propósito:** Documentar las preguntas de descubrimiento y alineación realizadas al inicio de la Etapa 1, las alternativas evaluadas, la decisión adoptada por el equipo y el razonamiento técnico/de negocio que la respalda. Este documento sirve como insumo directo para los ADRs en `docs/adr/` y evidencia en `docs/USO_IA.md` que las decisiones arquitectónicas fueron tomadas por el equipo.

**Fecha:** 01/12/2026  
**Participantes:** Alejandro, Milton y Juan Manuel (con apoyo de entrevista guiada `/grill-me`).

---

## Resumen de decisiones y su justificación

### 1. Conformación del equipo y distribución de roles TSPi
- **Pregunta:** ¿Cuántos integrantes conforman el equipo y cómo se asignan los 5 roles de TSPi?
- **Alternativas evaluadas:** Equipo de 5 personas (1 rol c/u), equipo de 4 personas, o equipo de 3 personas con dobles asignaciones explícitas.
- **Elección del equipo:** Equipo de **3 integrantes** (**Alejandro** `@AlejoPress4`, **Juan Manuel** `@Aguirre1124` y **Milton** `@Molton321`), asignando a cada integrante **un rol primario y un rol secundario explícito** para cubrir los 5 roles de TSPi:
  - **Alejandro (`@AlejoPress4`):** Líder de equipo *(rol primario)* + Gerente de desarrollo *(rol secundario compartido)*.
  - **Juan Manuel (`@Aguirre1124`):** Gerente de planeación *(rol primario)* + Gerente de calidad y proceso *(rol secundario)*.
  - **Milton (`@Molton321`):** Gerente de soporte *(rol primario)* + Gerente de desarrollo *(rol secundario compartido)*.
- **Por qué (anclado en drivers):** Refleja la realidad del equipo (`RN-01`), equilibra la carga al dar exactamente un rol primario y un rol secundario a cada integrante, agrupa roles de alta afinidad operativa (planeación + calidad y proceso en Juan Manuel; soporte + desarrollo en Milton; liderazgo + desarrollo en Alejandro) y respalda la custodia arquitectónica entre dos Gerentes de desarrollo para mantener coherencia entre `docs/`, `specs/` y `src/`. Además define una capacidad realista de 54 h netas totales (27 h por iteración), justificando un monolito modular MVP sin sobre-ingeniería.
- **Trazabilidad:** `RN-01`, [roles.md](roles.md), [normas.md](normas.md), [ADR-002](../adr/ADR-002-estructura-monolito-modular.md).

---

### 2. Estilo arquitectónico principal (`ADR-001`)
- **Pregunta:** ¿Arquitectura Hexagonal, Clean Architecture, o dejar `ADR-001` en estado `Propuesto` (recomendando Hexagonal) en Etapa 1 para aceptarlo al iniciar Etapa 2?
- **Alternativas evaluadas:**
  1. Aceptar Arquitectura Hexagonal de inmediato en Etapa 1.
  2. Aceptar Clean Architecture de inmediato en Etapa 1.
  3. Dejar `ADR-001` en estado **`Propuesto`** (recomendando Arquitectura Hexagonal) en Etapa 1 y formalizarlo como **`Aceptado`** al iniciar la Etapa 2.
- **Elección del equipo:** **Opción 3** — `ADR-001` en estado `Propuesto` recomendando **Arquitectura Hexagonal (Puertos y Adaptadores)** dentro de un **Monolito Modular**.
- **Por qué (anclado en drivers):**
  - Cumple textualmente la directriz del cronograma docente (Semana 0: ADR propuesto; Iteración 1: ADR aceptado).
  - La Arquitectura Hexagonal encaja de forma directa con el objetivo central del proyecto (`RT-01`, `RT-02`, `EAC-01`): aislar el núcleo mediante puertos explícitos de entrada y salida para intercambiar múltiples adaptadores externos (dos pasarelas de pago, dos servicios de mensajería, SIA, base de datos relacional y dos implementaciones de `Reloj`) sin tocar el dominio ni los casos de uso.
- **Trazabilidad:** `RT-01`, `RT-02`, `RT-04`, `EAC-01`, [ADR-001](../adr/ADR-001-estilo-arquitectonico.md).

---

### 3. Tecnología de Backend (lenguaje del núcleo)
- **Pregunta:** ¿Qué tecnología elegir para el Backend y el núcleo del sistema?
- **Alternativas evaluadas:** Python 3.12 + FastAPI, TypeScript + Node.js (Express/Fastify), Java 21 + Spring Boot, C# (.NET 8).
- **Elección del equipo (provisional / `Propuesto`):** **TypeScript + Node.js** (Express como adaptador HTTP delgado) + `dependency-cruiser`.
- **Por qué (anclado en drivers):**
  - Unifica el lenguaje con el Frontend (TypeScript en todo el repositorio), eliminando fricción cognitiva para un equipo de 3 personas en 2 semanas (`RN-01`) y facilitando que cualquier integrante defienda y modifique cualquier módulo en la sustentación individual de 15 minutos.
  - Ofrece `interface` nativas en tiempo de compilación para puertos de entrada/salida con cero dependencias externas en `hexagono/`.
  - Permite automatizar la verificación de la regla de dependencia con `dependency-cruiser` (herramienta referenciada en la Diapositiva 3 del curso).
- **Estado:** Se deja en estado **`Propuesto`** en [ADR-003](../adr/ADR-003-tecnologia-backend-typescript.md) para poder ajustarlo si el equipo cambia de stack al revisar su propuesta antes de la Etapa 2.

---

### 4. Tecnología de Frontend Web
- **Pregunta:** ¿Qué tecnología usar para la interfaz web funcional de organizador y comprador?
- **Alternativas evaluadas:** React + Vite + TypeScript, Angular + TypeScript, Next.js, vistas web simples server-side.
- **Elección del equipo (provisional / `Propuesto`):** **React + Vite + TypeScript**.
- **Por qué (anclado en drivers):**
  - Comparte lenguaje TypeScript y contratos DTO con el backend (`RN-01`).
  - Funciona estrictamente como cliente HTTP externo desacoplado del adaptador REST del backend (evitando mezclar lógica de negocio en el cliente, a diferencia de frameworks full-stack SSR).
  - Menor boilerplate que Angular para construir pantallas funcionales MVP (el diseño visual no es criterio evaluado según `RT-05`).
- **Estado:** `Propuesto` en [ADR-004](../adr/ADR-004-tecnologia-frontend-react-vite.md).

---

### 5. Base de datos relacional
- **Pregunta:** ¿Qué motor relacional y forma de despliegue elegir para `ADR-005`?
- **Alternativas evaluadas:** PostgreSQL en Docker Compose, SQLite embebido local, MySQL 8 en Docker Compose.
- **Elección adoptada por recomendación (provisional / `Propuesto`):** **PostgreSQL en Docker Compose**.
- **Por qué (anclado en drivers):**
  - Garantiza transacciones ACID reales con bloqueo a nivel de fila (`SELECT ... FOR UPDATE`), indispensable para cumplir la regla de negocio de cero sobreventa bajo reservas concurrentes (`EAC-02`, `RNeg-02`).
  - Alineado con el motor relacional de referencia del curso (`RT-03`) y reproducible en un comando mediante `docker compose up -d` para la instalación desde cero (`RT-05`).
- **Estado:** `Propuesto` en [ADR-005](../adr/ADR-005-persistencia-postgresql.md) (abierto a ajuste en la revisión de la propuesta del equipo).

---

### 6. Estrategia de pasarelas de pago y servicio de mensajería
- **Pregunta:** ¿Cómo estructurar las integraciones externas de pago y mensajería para demostrar el intercambio por `.env` sin modificar el núcleo?
- **Alternativas evaluadas:**
  1. Dos pasarelas simuladas + mensajería dual local (consola + Mailpit).
  2. Todo simulado sin servicios externos.
  3. Integraciones reales (**ePayco Sandbox** + **Resend**) con incorporación del segundo adaptador en Iteración 2.
- **Elección del equipo:**
  - **Iteración 1:** Integrar **ePayco (Sandbox)** como pasarela real y **Resend** como servicio real de mensajería (sin pasarela simulada).
  - **Iteración 2:** Agregar en Pull Requests separados la **segunda pasarela real en Sandbox** (Wompi o MercadoPago) y el **segundo servicio de mensajería** (SMTP/Nodemailer o Consola/Archivo), seleccionables mediante `.env`.
- **Por qué (anclado en drivers):**
  - Entrega integraciones reales de valor en un escenario cercano a producción (`RT-06`).
  - Al agregar el segundo adaptador de pasarela (`IT-04`) y el segundo adaptador de mensajería (`IT-05`) en commits/PRs posteriores al cierre del núcleo en Iteración 1, el historial de Git demuestra de forma irrefutable (`git show --stat`) que **0 líneas del núcleo (`hexagono/`) fueron modificadas** (`RT-02`, `EAC-01`).
- **Trazabilidad:** `RT-02`, `RT-06`, `EAC-01`, [ADR-006](../adr/ADR-006-integracion-pasarelas-pago.md), [ADR-007](../adr/ADR-007-servicio-mensajeria-notificaciones.md).

---

### 7. Acceso del Organizador y control del Reloj en demostración
- **Pregunta:** Sabiendo que el comprador no usa contraseña, ¿cómo accede el organizador y cómo se opera el reloj controlable durante la sustentación?
- **Alternativas evaluadas:**
  1. Login simple correo/contraseña + JWT para Organizador y barra de control de reloj en la UI activa solo cuando `CLOCK_MODE=controllable`.
  2. Selector directo de organizador sin login + control de reloj en UI.
  3. Login JWT + reloj controlable solo por API/CLI.
- **Elección del equipo:** **Opción 1** — Login simple con correo/contraseña y **JWT** para el Organizador (manteniendo al Comprador 100% sin contraseña) + **barra de control de reloj en la interfaz web** visible únicamente cuando `CLOCK_MODE=controllable`.
- **Por qué (anclado en drivers):**
  - Protege las operaciones administrativas (crear, publicar y cancelar eventos) cumpliendo autenticidad y seguridad (`EAC-05`) sin violar la regla de negocio de comprador sin contraseña (`RNeg-03`).
  - Facilita demostrar en vivo y en segundos el vencimiento de reservas a los 10 minutos, la confirmación tardía y el cierre de venta a la hora de inicio del evento (`RT-04`, `EAC-03`).
- **Trazabilidad:** `RT-04`, `PA-02`, `PA-04`, `EAC-03`, `EAC-05`, [ADR-008](../adr/ADR-008-reloj-como-puerto.md), [ADR-009](../adr/ADR-009-acceso-actores-y-sia-simulado.md).

---

### 8. Separación estricta de Etapa 1 (Bases) y Etapa 2 (Desarrollo) bajo alcance MVP
- **Pregunta:** ¿Generar solo las bases documentales/SDD en Etapa 1 sin código en `src/`, o incluir también el scaffolding técnico ejecutable?
- **Alternativas evaluadas:**
  1. Etapa 1 puramente documental, de gobierno TSPi y de preparación SDD (`src/` vacío con `.gitkeep`), permitiendo refinar tecnologías y propuesta antes de programar.
  2. Etapa 1 con scaffolding ejecutable ya generado.
  3. Traer plantilla `prompts/` externa.
- **Elección del equipo:** **Opción 1** — Construir bases sólidas y claras en Etapa 1 **sin generar código aún**, acotando estrictamente el alcance a un **MVP** y definiendo reglas precisas en `AGENTS.md` y `prompts/` para gobernar el comportamiento del agente en la Etapa 2.
- **Por qué (anclado en drivers):**
  - Evita retrabajo si el equipo decide ajustar alguna tecnología o caso de uso al integrar su propuesta final (`RN-01`, `RN-04`).
  - Aplica SDD en su espíritu original: primero la arquitectura y las especificaciones revisadas por humanos, después el código.

---

## Puntos abiertos para refinar antes de cerrar la Etapa 1

1. Confirmar o ajustar las tecnologías marcadas como `Propuesto` (`ADR-003` Express vs. Fastify u otro backend, `ADR-004` Frontend, `ADR-005` PostgreSQL vs. SQLite/MySQL).
2. Definir cuál será la **segunda pasarela real en Sandbox** para `IT-04` en Iteración 2 (**Wompi Sandbox** o **MercadoPago Sandbox**) y el **segundo adaptador de mensajería** para `IT-05` (**SMTP/Nodemailer** o **Consola/Archivo HTML**).
3. Alinear la propuesta detallada del equipo (casos de uso, modelo de dominio y escenarios Gherkin) antes de pasar `ADR-001` a `Aceptado` e iniciar la Etapa 2.
