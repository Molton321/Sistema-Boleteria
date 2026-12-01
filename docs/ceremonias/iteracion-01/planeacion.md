# Planeación de la iteración 1

Fecha: 01/12/2026 · Duración: 1 semana · Lidera: **Juan Manuel** (Gerente de planeación) · Convoca: **Alejandro** (Líder de equipo)  
Asisten: **Alejandro** (`@AlejoPress4`), **Juan Manuel** (`@Aguirre1124`) y **Milton** (`@Molton321`)

---

## 1. Objetivo de la iteración

Formalizar la aceptación del estilo arquitectónico (`ADR-001`), completar las vistas `4+1` y secuencias arquitectónicas, y construir y validar el núcleo hexagonal MVP con autenticación de organizador, gestión y publicación de eventos, cartelera, reservas con tarifa SIA y bloqueo atómico de cupo, reloj controlable y pago completo mediante **ePayco Sandbox** con emisión de boletas QR enviadas por **Resend** (etiqueta **`v0.1`**).

---

## 2. Capacidad del equipo (`RN-01`)

- **Disponibilidad bruta del proyecto (2 semanas):** `3 integrantes × 12 h/semana × 2 semanas = 72 h`
- **Descuentos obligatorios:**
  - Ceremonias (planeación, seguimiento diario, refinamiento, revisión, retrospectiva): `6 h` (`3 h` por iteración)
  - Margen de imprevistos (~20 %: otras materias, evaluaciones, ajustes sandbox): `12 h` (`6 h` por iteración)
- **Capacidad neta de desarrollo del proyecto:** `54 h`
- **Capacidad neta de la Iteración 1:** **`27.0 h`** (`9.0 h` netas por integrante)

> **Regla cumplida:** Total planeado en Iteración 1 = **`26.0 h` de `27.0 h`** (1.0 h de holgura). Ningún sub-issue supera las **4 horas**.

---

## 3. Ítems seleccionados para la Iteración 1

| Ref. Backlog | Ítem | Tipo | Prioridad (`drivers.md`) | Estimación (h) | Spec / Origen |
| :--- | :--- | :--- | :--- | :---: | :--- |
| `IT-01` | Entorno base TS/React, PostgreSQL Docker, migraciones y `dependency-cruiser` + completar vistas `4+1` | Técnico | Hacer ya | 3.0 h | `ADR-001`..`ADR-005`, `PA-01` |
| `IT-02` | Puerto `Reloj`, `RelojSistema`, `RelojControlable` y barra de control UI | Técnico | Atender primero | 2.0 h | `RT-04`, `ADR-008`, `PA-04` |
| `IT-03` | Script de datos de demostración, `AdaptadorSIASimulado` y `README.md` base | Técnico | Hacer ya | 2.0 h | `RT-05`, `ADR-009`, `PA-06` |
| `CU-09` | Autenticar organizador (login JWT y middleware administrativo) | Caso de uso | Hacer ya | 2.0 h | [specs/009](../../../specs/009-autenticar-organizador/spec.md) |
| `CU-01` | Gestionar evento y localidades en borrador | Caso de uso | Hacer ya | 3.0 h | [specs/001](../../../specs/001-gestionar-evento-borrador/spec.md) |
| `CU-02` | Publicar evento en cartelera | Caso de uso | Hacer ya | 1.5 h | [specs/002](../../../specs/002-publicar-evento/spec.md) |
| `CU-03` | Consultar cartelera y cupo disponible | Caso de uso | Hacer ya | 2.0 h | [specs/003](../../../specs/003-consultar-cartelera/spec.md) |
| `CU-04` | Reservar boletas con cálculo de tarifa SIA y plazo 10 min | Caso de uso (Primario) | Atender primero | 5.0 h | [specs/004](../../../specs/004-reservar-boletas/spec.md) |
| `CU-05` | Pagar reserva con ePayco Sandbox y emitir boletas QR con Resend | Caso de uso (Primario) | Atender primero | 5.5 h | [specs/005](../../../specs/005-pagar-reserva-boletas/spec.md) |
| **Total** | **9 ítems (6 casos de uso + 3 técnicos)** | | | **26.0 h / 27.0 h** | |

### Ítems que pasan a la Iteración 2 (capacidad restante: 27.0 h)
- `CU-06` Procesar confirmación tardía de pago con reembolso automático (`4.0 h`)
- `CU-07` Cancelar evento publicado con reembolsos por el mismo medio y notificación (`4.5 h`)
- `CU-08` Consultar mis reservas y boletas con QR (`2.5 h`)
- `IT-04` Integrar segunda pasarela Sandbox (Wompi/MercadoPago) vía `.env` con 0 cambios en núcleo (`3.5 h`)
- `IT-05` Integrar segundo servicio de mensajería vía `.env` con 0 cambios en núcleo (`2.5 h`)
- Ajustes de Revisión 1, issues `mejora` de Retrospectiva 1 y cierre documental `v1.0` (`6.0 h`)  
*(Estimación preliminar Iteración 2: ~23.0 h de 27.0 h disponibles).*

---

## 4. Tareas (sub-issues <= 4 h) y balance de carga por integrante

| Sub-issue | Ítem padre | Tareas `tasks.md` agrupadas | Responsable | Estimación (h) |
| :--- | :--- | :--- | :--- | :---: |
| `SUB-01` | `IT-01` | Scaffolding TS/Express/React, Docker PostgreSQL, migraciones, `dependency-cruiser` y vistas faltantes | Milton | 3.0 h |
| `SUB-02` | `IT-02` | Puerto `Reloj`, `RelojSistema`, `RelojControlable`, `/api/reloj` y barra UI | Milton | 2.0 h |
| `SUB-03` | `IT-03` | `AdaptadorSIASimulado`, `ScriptDatosDemo` y `README.md` ejecutable desde cero | Milton | 2.0 h |
| `SUB-04` | `CU-09` | `T-01` a `T-07` de `specs/009-autenticar-organizador/tasks.md` | Juan Manuel | 2.0 h |
| `SUB-05` | `CU-01` | `T-01` a `T-08` de `specs/001-gestionar-evento-borrador/tasks.md` | Juan Manuel | 3.0 h |
| `SUB-06` | `CU-02` | `T-01` a `T-05` de `specs/002-publicar-evento/tasks.md` | Juan Manuel | 1.5 h |
| `SUB-07` | `CU-03` | `T-01` a `T-06` de `specs/003-consultar-cartelera/tasks.md` | Juan Manuel | 2.0 h |
| `SUB-08` | `CU-04` | Dominio, puertos y caso de uso (`T-01` a `T-05` de `specs/004`) | Alejandro | 3.0 h |
| `SUB-09` | `CU-04` | Adaptador PG `FOR UPDATE`, rutas HTTP, UI y validación (`T-06` a `T-09` de `specs/004`) | Milton | 2.0 h |
| `SUB-10` | `CU-05` | Dominio, puertos, caso de uso, persistencia y QR (`T-01` a `T-04` de `specs/005`) | Alejandro | 3.0 h |
| `SUB-11` | `CU-05` | `AdaptadorEpaycoSandbox`, `AdaptadorResend`, fábrica `.env`, HTTP, UI y validación (`T-05` a `T-08` de `specs/005`) | Alejandro | 2.5 h |

### Resumen de carga por integrante (objetivo <= 9.0 h)
- **Milton:** `3.0 + 2.0 + 2.0 + 2.0 = 9.0 h`
- **Juan Manuel:** `2.0 + 3.0 + 1.5 + 2.0 = 8.5 h`
- **Alejandro:** `3.0 + 3.0 + 2.5 = 8.5 h`

---

## 5. Riesgos identificados para la Iteración 1

| Riesgo | Responsable de seguimiento | Acción preventiva |
| :--- | :--- | :--- |
| Configuración de credenciales y webhook local de ePayco Sandbox (`R-02`). | Alejandro (Desarrollo) | Validar credenciales y consulta `ref_payco` antes de implementar `T-05` de `CU-05`. |
| Restricción de destinatarios de Resend sin dominio propio (`R-03`). | Milton (Soporte) | Cargar correos autorizados en el `ScriptDatosDemo` (`IT-03`). |
| Fuga de dependencias hacia `hexagono/` al implementar rápido con IA (`R-04`). | Juan Manuel (Calidad y proceso) | Configurar `.dependency-cruiser.cjs` desde `SUB-01` y exigir 0 violaciones en cada PR. |
| Posible cambio de decisión tecnológica tras revisar la propuesta del equipo. | Alejandro y Milton (Desarrollo) | Mantener `ADR-001`, `ADR-003`, `ADR-004` y `ADR-005` en `Propuesto` hasta aprobación final antes de iniciar `SUB-01`. |

---

## 6. Compromiso del equipo

El equipo se compromete a iniciar la Etapa 2 tras aprobar las bases y congelar las decisiones tecnológicas, manteniendo:
- 1 tarea `T-xx` por sesión y por commit con ID trazable.
- Pull Requests con `Closes #<n>` revisados por un integrante distinto al autor.
- Actualización diaria del tablero de GitHub Projects y seguimiento en Discussions (`Daily`).
- Cierre con revisión, demostración, retrospectiva y etiqueta **`v0.1`**.

**Firman:** Alejandro (Líder / Desarrollo) · Juan Manuel (Planeación / Calidad y proceso) · Milton (Soporte / Desarrollo)
