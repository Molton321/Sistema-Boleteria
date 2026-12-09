# Retrospectiva de la iteración 1

Fecha: 03/12/2026 · Modera: **Juan Manuel** (Gerente de calidad y proceso, `@Aguirre1124`)  
Participan: **Alejandro** (`@AlejoPress4`), **Juan Manuel** (`@Aguirre1124`) y **Milton** (`@Molton321`)  
Formato: **Bien · Mejorar · Acciones** *(conforme a la guía del proyecto y Diapositiva 8)*

---

## 1. Datos de la iteración

- **Horas planeadas:** `26.0 h` (sobre capacidad de `27.0 h`).
- **Horas reales:** `~17.5 h` *(estimado por trazabilidad de commits/PRs: Milton `~7.0 h`, Alejandro `~6.0 h`, Juan Manuel `~4.5 h`)*.
- **Ítems terminados en `v0.1`:** `3` de `9` (`IT-01`, `IT-02`, `IT-03`), más `SUB-08` (`CU-04` `T-01`..`T-05`) en PR `#31` (CI en verde) y `CU-09` parcial (`T-01`..`T-03`) en PR `#32` (aprobado), pendientes de integración.
- **Calidad arquitectónica:** **`0` violaciones** de regla de dependencia (`dependency-cruiser`) y CI en verde en todos los PRs integrados.

---

## 2. Qué salió bien

- **CI automático como red de seguridad:** el flujo en GitHub Actions con `dependency-cruiser`, builds de backend/frontend y PostgreSQL 16 real (`npm run migrate` y `npm run seed` idempotente) detectó errores temprano y garantizó la regla de dependencia automáticamente en cada PR.
- **Bases técnicas y documentales sólidas:** quedaron aceptados todos los ADRs (`ADR-001` a `ADR-009`), completas las vistas `4+1` con diagramas de secuencia (`ESC-01` a `ESC-04`), el puerto `Reloj` con `BarraReloj.tsx` y el `AdaptadorSIASimulado`.
- **Desacoplamiento limpio entre módulos:** el diseño de `RepositorioReservas` (`ContextoLocalidadBloqueada`) en `SUB-08` permitió implementar el núcleo de `CU-04` sin tocar `evento.ts` ni `localidad.ts`, evitando conflictos de merge con `CU-01`.
- **Seguimiento diario habilitado:** se activó GitHub Discussions (categoría `Daily`) con el hilo `Iteración #1`.

---

## 3. Qué se puede mejorar

- **Dependencias de camino crítico entregadas tarde:** `SUB-08` (`#22`) salió al cierre de la iteración, lo que bloqueó a Milton para completar `SUB-09` (`#23`) antes de la etiqueta `v0.1`.
- **PRs encadenados contra `main`:** al crear ramas dependientes de PRs aún sin integrar y apuntarlas a `main`, se mezclaron commits y aumentó el tamaño de los diffs revisados.
- **Ausencia de cortes diarios integrados en `main`:** los 6 casos de uso funcionales (`CU-09`, `CU-01`..`CU-05`) no alcanzaron a integrarse antes del corte `v0.1`, concentrando riesgo en la Iteración 2.
- **Verificación temprana de credenciales externas (`R-02`/`R-03`):** el equipo ya definió **Wompi Sandbox** (`IT-04`) y **SMTP / Nodemailer** (`IT-05`) como segundos proveedores; queda pendiente verificar temprano en Iteración 2 las credenciales activas de ePayco Sandbox, Wompi Sandbox, Resend y SMTP para evitar bloqueos en las demostraciones.

---

## 4. Acciones de mejora (issues con etiqueta `mejora`)

> **Regla de la guía del proyecto:** cada acción de la primera retrospectiva debe crearse como un issue en GitHub con la etiqueta **`mejora`** y verificarse explícitamente en la Retrospectiva de la Iteración 2.

| Acción concreta | Responsable | Cómo se verifica en Iteración 2 | Issue (`mejora`) |
| :--- | :--- | :--- | :---: |
| **1. PRs pequeños y con rama base correcta:** cuando un PR dependa de otra rama aún no mergeada, apuntar el PR a la rama padre (no a `main`) y reorientar a `main` tras integrarla. | Milton (Soporte) y todo el equipo | `100 %` de PRs de Iteración 2 con diffs acotados a su sub-issue, sin commits mezclados de ramas ajenas. | [`#33`](https://github.com/Molton321/Sistema-Boleteria/issues/33) |
| **2. Desbloquear dependencias de camino crítico antes del día 2:** publicar primero contratos/puertos y entidades compartidas (`CU-01`, `CU-05`, `CU-06`) antes de exigir adaptadores/UI dependientes. | Alejandro y Milton (Desarrollo) | Ningún integrante pasa más de `24 h` bloqueado por falta de contrato/puerto de otro compañero. | [`#34`](https://github.com/Molton321/Sistema-Boleteria/issues/34) |
| **3. Cortes diarios con código integrado y Daily al día:** cada integrante publica avance diario en Discussions (`Daily`) y abre/actualiza PR pequeño con al menos 1 tarea `T-xx` antes de las 8:00 p. m. | Alejandro (Líder) y Juan Manuel (Calidad) | Registro diario continuo en `Daily` y flujo constante de PRs integrados desde el día 1 de Iteración 2 (sin acumulación al último día). | [`#35`](https://github.com/Molton321/Sistema-Boleteria/issues/35) |
| **4. Balanceo proactivo de carga a mitad de iteración:** revisar el tablero en el refinamiento del día 3 y redistribuir sub-issues si algún integrante supera su capacidad o tiene riesgo de cuello de botella. | Juan Manuel (Planeación) y Alejandro (Líder) | Revisión de avance registrada a mitad de Iteración 2 con reasignaciones reflejadas en GitHub Projects. | [`#36`](https://github.com/Molton321/Sistema-Boleteria/issues/36) |

---

## 5. Seguimiento de acciones anteriores

- No aplica en Iteración 1 (primera retrospectiva del proyecto). Todas las acciones de la sección 4 se auditarán al cierre de la Iteración 2 en `docs/ceremonias/iteracion-02/retrospectiva.md`.
