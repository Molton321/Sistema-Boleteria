# Acta de reunión extraordinaria — Cambio de pasarelas de pago (Iteración 2)

- **Fecha:** 09/12/2026
- **Convoca y lidera:** **Alejandro** (`@AlejoPress4`, Líder de equipo / Gerente de desarrollo)
- **Asisten:** **Alejandro** (`@AlejoPress4`), **Juan Manuel** (`@Aguirre1124`, Planeación / Calidad y proceso) y **Milton** (`@Molton321`, Soporte / Desarrollo)
- **ADRs resultantes:** [ADR-010](../../adr/ADR-010-reemplazo-pasarela-principal-stripe.md) y [ADR-011](../../adr/ADR-011-segunda-pasarela-simulada-respaldo.md) *(reemplazan a [ADR-006](../../adr/ADR-006-integracion-pasarelas-pago.md))*

---

## 1. Motivo de la reunión y diagnóstico del problema

El Líder de equipo convocó una reunión extraordinaria para abordar un bloqueador detectado con las pasarelas de pago colombianas seleccionadas inicialmente (**ePayco Sandbox** y **Wompi Sandbox**):

- **No es un fallo técnico ni de integración del código:** los puertos `PasarelaPago` y `RegistroPasarelasPago` y la arquitectura hexagonal funcionan correctamente.
- **Es un bloqueador de datos comerciales/legales de negocio no contemplado al inicio:** tanto ePayco como Wompi requieren información comercial formal de un comercio constituido (RUT/NIT empresarial, documentación mercantil, cuenta bancaria comercial y validaciones KYC/KYB) para habilitar cuentas y credenciales plenamente operativas. Como equipo estudiantil universitario en un proyecto académico sin presupuesto ni empresa constituida (`RN-04`), no disponemos de dichos datos de negocio.

---

## 2. Decisiones arquitectónicas acordadas

Por consenso del equipo (regla 3.1 de [normas.md](../../equipo/normas.md)), se acordó reemplazar las dos pasarelas mediante dos ADRs independientes:

1. **[ADR-010](../../adr/ADR-010-reemplazo-pasarela-principal-stripe.md) — Pasarela principal: Stripe (Test Mode) (`PAYMENT_GATEWAY=stripe`)**
   - Elegida por la facilidad de configuración desde el lado de negocio: permite habilitar Test Mode, llaves de prueba (`sk_test_...`, `pk_test_...`, `whsec_...`), cobros en `COP`, tarjetas de prueba deterministas (`APROBADO`, `RECHAZADO`, `PENDIENTE`), webhooks firmados (`Stripe-Signature`) y reembolsos reales vía API sin exigir documentación de empresa real.
2. **[ADR-011](../../adr/ADR-011-segunda-pasarela-simulada-respaldo.md) — Segunda pasarela y respaldo operativo: Pasarela Simulada (`PAYMENT_GATEWAY=simulada`)**
   - Implementada detrás del mismo puerto `PasarelaPago` para:
     - Cumplir y demostrar en vivo `RT-02` y `EAC-01` (intercambio `stripe` ↔ `simulada` editando solo `.env` en `< 2 min` con **`0` cambios en `src/backend/hexagono/`**).
     - Actuar como **plan de contingencia / respaldo offline** en caso de que Stripe o la red fallen durante la sustentación (`R-02`), y facilitar la demostración determinista de confirmación tardía (`CU-06` / `EAC-03`) y reembolsos (`CU-07`).

---

## 3. Plan de acción y asignación de responsabilidades

| Acción | Responsable | Entregable / Criterio de aceptación |
| :--- | :--- | :--- |
| Formalizar `ADR-010` y `ADR-011`, marcar `ADR-006` como reemplazado y actualizar toda la documentación (`arquitectura.md`, `drivers.md`, `vision.md`, `contexto.md`, vistas `4+1`, diagramas `.puml`, `specs/005`, `AGENTS.md`, `README.md`, `USO_IA.md` y actas) sin tocar código fuente (`src/`). | **Alejandro** (`@AlejoPress4`, Líder) | Rama y PR documental dedicados (`docs/adr-cambio-pasarelas-stripe-simulada`) justificando el motivo del cambio. |
| Implementar `AdaptadorStripeSandbox` (`PAYMENT_GATEWAY=stripe`) y `AdaptadorPasarelaSimulada` (`PAYMENT_GATEWAY=simulada`), actualizar `fabrica-adaptadores.ts`, `rutas-webhooks-pagos.ts` y `.env.example`, y retirar/reemplazar los adaptadores previos de ePayco/Wompi. | **Milton** (`@Molton321`, Desarrollo / Soporte) | PR de código dedicado con `git diff --stat` verificando **`0` archivos modificados en `src/backend/hexagono/`**, `npm run typecheck`, `npm run arch:check` (`0 violations`) y evidencia de intercambio `stripe` ↔ `simulada`. |
| Revisar los PRs (documental y de implementación), actualizar el tablero de GitHub Projects y validar cumplimiento de `EAC-01` y `checklist-pr.md`. | **Juan Manuel** (`@Aguirre1124`, Planeación / Calidad) | Aprobación en GitHub verificando inmutabilidad del núcleo y coherencia `spec-anchored`. |

---

## 4. Registro de archivos impactados por la decisión (`ADR-010` y `ADR-011`)

Trazabilidad completa de los **27 archivos** creados o actualizados en el PR documental de la rama `docs/adr-cambio-pasarelas-stripe-simulada`, sin tocar código fuente (`src/`):

### A. Decisiones arquitectónicas (`docs/adr/`)
| Archivo | Acción | Cambio aplicado |
| :--- | :--- | :--- |
| `docs/adr/ADR-010-reemplazo-pasarela-principal-stripe.md` | Creado | Formaliza la adopción de **Stripe (Test Mode)** (`PAYMENT_GATEWAY=stripe`) como pasarela principal en reemplazo de ePayco Sandbox por ausencia de datos comerciales/legales de negocio. |
| `docs/adr/ADR-011-segunda-pasarela-simulada-respaldo.md` | Creado | Formaliza la adopción de **Pasarela Simulada** (`PAYMENT_GATEWAY=simulada`, implementada por Milton) como segunda pasarela configurable y mecanismo de respaldo operativo. |
| `docs/adr/ADR-006-integracion-pasarelas-pago.md` | Actualizado *(solo estado)* | Cambia únicamente `## Estado` a `Reemplazado por ADR-010 y ADR-011`, respetando la inmutabilidad de ADRs ya aceptados (`AGENTS.md`). |

### B. Documentación arquitectónica y vistas `4+1` (`docs/`)
| Archivo | Acción | Cambio aplicado |
| :--- | :--- | :--- |
| `docs/arquitectura.md` | Actualizado | Versión `0.3`, estrategia de solución, matriz de cobertura (`ADR-001` a `ADR-011`), índice de ADRs, `PA-05`, `EAC-01`/`EAC-03` y riesgo `R-02`. |
| `docs/drivers.md` | Actualizado | Estímulos de `EAC-01`/`EAC-03` y restricciones `RT-02` y `RT-06` alineadas a `Stripe Test Mode` + `Pasarela Simulada`. |
| `docs/vision.md` | Actualizado | Alcance MVP, `ST-07`, `RT-06`, supuesto `S-04` (Stripe CLI / túnel / simulada) y riesgo `R-02`. |
| `docs/contexto.md` | Actualizado | Descripción de `Pasarela de pago` (`stripe` / `simulada`) y `Servicio de mensajería` (`resend` / `nodemailer`) + trazas `ADR-010`, `ADR-011`. |
| `docs/vistas/01-logica.md` | Actualizado | Trazas `ADR-010` y `ADR-011` en `Pago`, `Reembolso` y justificación del atributo `proveedor`. |
| `docs/vistas/02-procesos.md` | Actualizado | Contenedores externos `Pasarela de pago` (`Stripe Test Mode` / `Pasarela Simulada`) y `Servicio de mensajería` (`Resend` / `SMTP Nodemailer`). |
| `docs/vistas/03-desarrollo.md` | Actualizado | Catálogo de adaptadores de salida: `AdaptadorStripeSandbox` (`ADR-010`), `AdaptadorPasarelaSimulada` (`ADR-011`) y `AdaptadorNodemailer` (`IT-05`). |
| `docs/vistas/04-fisica.md` | Actualizado | Despliegue con `Túnel HTTPS local / Stripe CLI`, nube `Stripe Test Mode` y operación local sin internet para `PAYMENT_GATEWAY=simulada`. |

### C. Diagramas PlantUML (`docs/diagramas/`)
| Archivo | Acción | Cambio aplicado |
| :--- | :--- | :--- |
| `docs/diagramas/contexto.puml` | Actualizado | Etiquetas de `Pasarela de pago` (`ADR-010`/`ADR-011`) y `Servicio de mensajería` (`Resend`/`SMTP Nodemailer`). |
| `docs/diagramas/02-procesos.puml` | Actualizado | Etiquetas externas y flujos desacoplados de `ref_payco`. |
| `docs/diagramas/03-desarrollo.puml` | Actualizado | Componentes `AdaptadorStripeSandbox`, `AdaptadorPasarelaSimulada`, `AdaptadorNodemailer` y leyenda de imports prohibidos. |
| `docs/diagramas/04-fisica.puml` | Actualizado | Nodo `Stripe Test Mode` + nota de respaldo `Pasarela Simulada` y `Túnel HTTPS local / Stripe CLI`. |
| `docs/diagramas/secuencias/cu05-pagar-reserva-boletas.puml` | Actualizado | Traza `ADR-010`/`ADR-011` y referencias `Stripe Test Mode / Pasarela Simulada`. |
| `docs/diagramas/secuencias/cu06-confirmacion-tardia.puml` | Actualizado | Traza `ADR-010`/`ADR-011` y validación por firma `Stripe-Signature` / local y referencia externa genérica. |
| `docs/diagramas/secuencias/cu07-cancelar-evento.puml` | Actualizado | Traza `ADR-010`/`ADR-011` y reembolso por proveedor original (`Stripe Test Mode` o `Pasarela Simulada`). |

### D. Especificaciones SDD, reglas y gestión de proceso
| Archivo | Acción | Cambio aplicado |
| :--- | :--- | :--- |
| `docs/ceremonias/iteracion-02/cambio-pasarelas.md` | Creado | Acta formal de la reunión extraordinaria del 09/12/2026 y este registro de archivos impactados. |
| `docs/ceremonias/iteracion-02/planeacion.md` | Actualizado | Actualización de riesgo `R-02` y sección 7 con la decisión de la reunión extraordinaria y asignación a Milton. |
| `specs/005-pagar-reserva-boletas/spec.md` | Actualizado | Traza `ADR-010`/`ADR-011` y escenario `EAC-01` alineado a Stripe / Simulada y Resend / Nodemailer. |
| `specs/005-pagar-reserva-boletas/plan.md` | Actualizado | Nota de actualización `ADR-010`/`ADR-011`, sección 1, tabla de adaptadores y cobertura de escenarios manteniendo intacto el núcleo. |
| `AGENTS.md` | Actualizado | Agrega `stripe` y `nodemailer` a imports prohibidos en `hexagono/`, enlaza `ADR-010`/`ADR-011` y actualiza integraciones vigentes. |
| `README.md` | Actualizado | Índice de ADRs (`ADR-001` a `ADR-011`), enlace a este acta y documentación clara de `PAYMENT_GATEWAY` (`stripe` / `simulada` objetivo vs. `epayco` / `wompi` actuales hasta el PR de Milton). |
| `docs/equipo/checklist-pr.md` | Actualizado | Agrega `stripe`, `wompi` y `nodemailer` a la verificación de regla de dependencia. |
| `prompts/5-validar.md` | Actualizado | Agrega `stripe`, `wompi` y `nodemailer` al comando `grep` de validación del núcleo. |
| `docs/USO_IA.md` | Actualizado | Registra la asistencia documental en `ADR-010`/`ADR-011` destacando la decisión humana tomada por el equipo. |

### E. Frontera respetada (archivos NO tocados en este PR)
- **`src/` (`0` archivos modificados):** toda la implementación de `AdaptadorStripeSandbox`, `AdaptadorPasarelaSimulada`, `fabrica-adaptadores.ts`, `rutas-webhooks-pagos.ts` y `.env.example` corresponde al PR de código de **Milton (`@Molton321`)**, verificando **`0` cambios en `src/backend/hexagono/`**.
- **Registros históricos preservados intactos:** `ADR-001` a `ADR-005` y `ADR-007` a `ADR-009`, `docs/equipo/alineacion-inicial.md`, `docs/ceremonias/iteracion-01/*`, `specs/005-pagar-reserva-boletas/tasks.md` y los reportes históricos `validacion.md`.

---

**Acordado por:** Alejandro (`@AlejoPress4`) · Juan Manuel (`@Aguirre1124`) · Milton (`@Molton321`)
