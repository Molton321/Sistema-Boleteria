# AGENTS.md: Sistema de Boletería para Eventos Culturales de la Universidad

Reglas permanentes del proyecto. Se entregan al agente al inicio de cada sesión junto con `docs/arquitectura.md` mediante `prompts/0-arranque.md`.

## 1. Fuentes de verdad
- `docs/arquitectura.md`: mapa central de visión, drivers, ADRs, vistas `4+1`, deuda técnica y glosario ubicuo.
- `docs/drivers.md`: catálogo completo de casos de uso (`CU-01` a `CU-09`), escenarios de calidad (`EAC-01` a `EAC-05`), restricciones (`RT-xx`, `RN-xx`) y matriz de priorización.
- `docs/adr/`: decisiones arquitectónicas vigentes. Nunca editar ni borrar un ADR en estado `Aceptado`; si cambia una decisión aceptada, se crea un ADR nuevo y se marca el anterior como `Reemplazado por ADR-0XX`.
- `specs/NNN-nombre/`: una carpeta por caso de uso del catálogo con el mismo número (`CU-04` → `specs/004-reservar-boletas/`), conteniendo `spec.md`, `plan.md`, `tasks.md` y `validacion.md`.
- **Regla spec-anchored:** si el código contradice `spec.md`, gana `spec.md`. Si `spec.md` está incompleta o parece incorrecta, **detenerse y preguntar al equipo**; nunca corregir el código sin actualizar primero `spec.md` en el mismo cambio.

## 2. Arquitectura y regla de dependencia (NO NEGOCIABLE)
- **Estructura general:** Monolito modular (`ADR-002`) con **Arquitectura Hexagonal (Puertos y Adaptadores)** (`ADR-001`, `Aceptado`).
- **Frontera estricta del núcleo (`src/backend/hexagono/`):**
  - `hexagono/dominio/` no importa nada externo (solo TypeScript estándar).
  - `hexagono/puertos/entrada/` define interfaces de casos de uso y DTOs con tipos simples.
  - `hexagono/puertos/salida/` define contratos de persistencia, pasarelas, mensajería, SIA, reloj, QR y autenticación usando únicamente entidades de `dominio/` o DTOs simples (jamás objetos HTTP ni filas SQL).
  - `hexagono/aplicacion/` solo importa `hexagono/dominio/` y `hexagono/puertos/`. Los módulos (`ModuloEventos`, `ModuloReservas`, `ModuloPagosYBoletas`, `ModuloAutenticacion`) **no tienen dependencias cíclicas entre sí**.
  - **PROHIBIDO:** ningún archivo dentro de `src/backend/hexagono/` puede importar nada de `src/backend/adaptadores/`, `express`, `pg`, SDKs de pasarelas (`stripe`, `epayco`, `wompi`, `mercadopago`), `resend`, `nodemailer`, `jsonwebtoken`, `bcrypt` ni `qrcode`.
- **El tiempo es un puerto (`ADR-008`):** prohibido invocar `new Date()` o `Date.now()` para obtener la hora actual dentro de `hexagono/`, y prohibido usar `NOW()` de PostgreSQL para reglas de vigencia o cierre de venta. Todo instante actual entra por el puerto `Reloj`.
- **Configuración externa (`ADR-006`, `ADR-010`, `ADR-011`, `ADR-007`, `ADR-008`):** `src/backend/main.ts` y `src/backend/configuracion/` son el único lugar que conoce núcleo y adaptadores, leyendo `.env` (`PAYMENT_GATEWAY`, `MESSAGING_PROVIDER`, `CLOCK_MODE`, `DATABASE_URL`, `JWT_SECRET`). Cambiar de pasarela o mensajería jamás modifica archivos de `hexagono/`.
- **Pila tecnológica aceptada (`ADR-003` a `ADR-005` en estado `Aceptado`):**
  - Backend: TypeScript (`strict: true`), Node.js, Express solo en `adaptadores/entrada/http/`, verificación de fronteras con `dependency-cruiser`.
  - Base de datos relacional: PostgreSQL 16 en Docker Compose accedido con `pg` y transacciones `SELECT ... FOR UPDATE` aisladas en `adaptadores/salida/persistencia/`.
  - Frontend: React + Vite + TypeScript en `src/frontend/` como cliente SPA externo que consume exclusivamente la API REST (sin duplicar reglas de negocio).
  - Integraciones: **Stripe (Test Mode)** como pasarela principal (`ADR-010`) + **Pasarela Simulada** como segunda pasarela configurable y respaldo operativo (`ADR-011`, reemplazan a ePayco/Wompi con 0 cambios en `hexagono/`); **Resend** + **SMTP / Nodemailer** (`ADR-007`); SIA simulado (`AdaptadorSIASimulado`, `ADR-009`).

## 3. Convenciones de código y alcance MVP
- **Clean Code y SOLID:** nombres reveladores de intención, funciones pequeñas (<= 30 líneas idealmente), pocos parámetros (usar DTOs/objetos), alta cohesión, bajo acoplamiento, sin duplicación (DRY).
- **Una responsabilidad / clase principal por archivo** en `src/backend/`.
- **Lenguaje ubicuo obligatorio:** usar exclusivamente los nombres del glosario en `docs/arquitectura.md` sección 10 (`Evento`, `Localidad`, `Comprador`, `Reserva`, `Pago`, `Boleta`, `Reembolso`, `PoliticaTarifa`, `Reloj`, etc.).
- **Protección de alcance MVP (`RN-04`):** prohibido agregar características no solicitadas en `spec.md` (sin mapas de sillas, sin contraseñas para compradores, sin microservicios, sin optimizaciones prematuras).
- **Validación:** conforme a la guía del proyecto, no se exigen pruebas unitarias automatizadas; cada caso de uso se valida escenario por escenario con evidencia real en `validacion.md` más verificación de la regla de dependencia con `dependency-cruiser` y `grep`.

## 4. Forma de trabajar (Protocolo SDD)
1. **Una fase por sesión:** ejecutar únicamente el archivo de `prompts/` indicado y detenerse al terminar para revisión humana. Nunca adelantar fases.
2. **Una tarea `T-xx` por sesión de implementación:** tocar únicamente los archivos listados en esa tarea dentro de `tasks.md`.
3. **Al cerrar una tarea de implementación:** marcar `[x]` en `tasks.md`, listar los archivos creados/modificados, ejecutar verificación de regla de dependencia si se tocó `src/backend/`, proponer el mensaje de commit incluyendo el ID `T-xx` y `CU-xx`, y **detenerse** para revisión del equipo.
4. **No inventar requisitos ni componentes:** si falta una regla funcional, marcar `# [NECESITA ACLARACIÓN: ...]` en `spec.md`. Si falta una decisión arquitectónica o componente que no existe en `docs/vistas/03-desarrollo.md`, detenerse y reportarlo para escribir el ADR primero.
5. **Revisión por rol TSPi:** Alejandro y Milton aprueban cada `plan.md` (como Gerentes de desarrollo); Juan Manuel coordina las tareas en GitHub Projects (`<= 4 h` por sub-issue, como Gerente de planeación) y aprueba cada PR (verificando regla de dependencia) y cada `validacion.md` (como Gerente de calidad y proceso); Milton administra el repositorio, `README.md`, `.env` y el script demo (como Gerente de soporte); Alejandro lidera las ceremonias y la interlocución con el docente (como Líder de equipo).
