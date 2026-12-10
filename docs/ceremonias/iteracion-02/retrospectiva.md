# Retrospectiva de la iteración 2

Fecha: 09/12/2026 · Modera: **Juan Manuel** (Gerente de calidad y proceso, `@Aguirre1124`)  
Participan: **Alejandro** (`@AlejoPress4`), **Juan Manuel** (`@Aguirre1124`) y **Milton** (`@Molton321`)  
Formato: **Bien · Mejorar · Acciones** *(igual que la [retrospectiva de la iteración 1](../iteracion-01/retrospectiva.md))*

---

## 1. Datos de la iteración

- **Integrado en `main` durante la iteración:** `CU-09`, `CU-01`, `CU-02`, `CU-03` (PR `#32` y `#45`), `CU-04` adaptadores (`#46`), `CU-05` (`#39`, `#40`), `IT-04` (`#47`), `IT-05` (`#48`), `CU-07` (`#50`), arreglo del flujo del comprador (`#51`) y cambio de pasarelas documentado con `ADR-010` y `ADR-011` (`#52`).
- **Pendiente al momento de esta retrospectiva:** `CU-06` (rama completa, con conflictos por resolver: `#64`), implementación de Stripe y Pasarela Simulada (`#54`), cierre `v1.0` (`#65`).
- **No entregado:** `CU-08` (`#12`), que estaba planeado como ítem condicional en la [planeación](planeacion.md).
- **Calidad arquitectónica:** `0` violaciones de la regla de dependencia (`dependency-cruiser`) en `main` (66 módulos al integrar `CU-05`, 69 al integrar `CU-07`).
- **Horas reales por integrante:** *se registran en `revision.md` de esta iteración (`#67`).*

---

## 2. Qué salió bien

- **La revisión de PRs encontró un problema de seguridad antes del merge.** En el PR `#40` el estado del pago se tomaba del cuerpo de la petición y el webhook no verificaba la firma: cualquiera podía marcar un pago como aprobado. Se pidieron cambios, se corrigió (`bc84bec`) y se comprobó que los pagos falsos quedan rechazados (`401`) antes de integrarlo.
- **El núcleo no se tocó al cambiar de proveedor.** `IT-04` (Wompi) e `IT-05` (Nodemailer) entraron con `0` archivos modificados en `src/backend/hexagono/`, que es lo que pide `EAC-01`.
- **Cero sobreventa comprobada.** En la revisión del PR `#46` se lanzaron 20 reservas al mismo tiempo sobre una localidad de aforo 4: 4 aceptadas y 16 rechazadas (`EAC-02`).
- **El cambio de pasarelas se registró como decisión, no como parche.** Al descubrir que ePayco y Wompi exigen documentos de empresa, se crearon `ADR-010` y `ADR-011` y se marcó `ADR-006` como reemplazado, sin editar su contenido.
- **Probar todo integrado mostró fallas que los PRs por separado no mostraban.** Al juntar todas las ramas se encontró que el botón "Continuar al pago" llevaba a una ruta inexistente y que la cartelera no enlazaba con la reserva; se corrigió en `#51`.

---

## 3. Qué se puede mejorar

- **Casi toda la integración se hizo el último día.** Del `#39` al `#53` se integraron el 09/12. Eso obligó a resolver conflictos de `main.ts` y `App.tsx` en cadena y dejó poco tiempo para probar.
- **PRs mergeados contra ramas que ya no existían en el flujo.** `#43` y `#44` se mergearon a ramas padre después de que esas ramas ya estaban en `main`; hubo que revertir (`#49`), pasar el código por `#45` y cerrar a mano los issues `#5`, `#6`, `#19` y `#20`, porque `Closes` solo funciona al mergear a `main`.
- **Dos casos de uso crearon la misma entidad del dominio.** `CU-06` y `CU-07` hicieron cada uno su propia `Reembolso` en `hexagono/dominio/reembolso.ts`, lo que generó un conflicto dentro del núcleo (`#64`).
- **Las credenciales de las pasarelas se verificaron tarde.** El riesgo `R-02` se materializó en la última noche: sin documentos de empresa no hay cuentas operativas de ePayco ni de Wompi, y hubo que cambiar de pasarela al cierre.
- **`CU-08` no alcanzó a entrar**, aunque ayuda a cerrar la experiencia del comprador sin contraseña.

---

## 4. Evaluación de las acciones de la iteración 1

| Acción (issue `mejora`) | Criterio | Resultado | Evidencia |
| :--- | :--- | :---: | :--- |
| [`#33`](https://github.com/Molton321/Sistema-Boleteria/issues/33) PRs pequeños y con rama base correcta | `100 %` de PRs sin commits mezclados | **No cumplida** | Las bases sí apuntaron a la rama padre, pero no se reorientaron a `main` antes del merge: `#43` y `#44` quedaron en ramas viejas y hubo que revertir en `#49`. |
| [`#34`](https://github.com/Molton321/Sistema-Boleteria/issues/34) Desbloquear contratos y puertos antes del día 2 | Nadie bloqueado más de `24 h` | **Parcial** | `CU-04` y `CU-05` publicaron primero su núcleo (`#31`, `#39`), pero `CU-06` y `CU-07` no compartieron la entidad `Reembolso` y la duplicaron. |
| [`#35`](https://github.com/Molton321/Sistema-Boleteria/issues/35) Cortes diarios con código integrado | Flujo constante de PRs desde el día 1 | **No cumplida** | La integración se concentró el 09/12 (`#39` a `#53`). |
| [`#36`](https://github.com/Molton321/Sistema-Boleteria/issues/36) Balanceo de carga a mitad de iteración | Reasignaciones en GitHub Projects | **Cerrada** | Issue cerrado el 09/12; las tareas de cierre se repartieron en el tablero (`#54` a `#69`). |

---

## 5. Acciones de mejora para un siguiente ciclo

| Acción concreta | Por qué | Cómo se verificaría |
| :--- | :--- | :--- |
| **1. Antes de mergear un PR encadenado, cambiar su base a `main`.** | Evita repetir lo de `#43`, `#44` y `#49`, y hace que `Closes` cierre los issues solo. | Ningún PR mergeado a una rama distinta de `main`. |
| **2. Revisar en `docs/vistas/01-logica.md` si una entidad ya existe o la está creando otro caso de uso, antes de crearla en `hexagono/dominio/`.** | Evita entidades duplicadas como `Reembolso`. | `0` conflictos `add/add` dentro de `hexagono/`. |
| **3. Verificar credenciales de servicios externos el día 1.** | El riesgo `R-02` se detectó el último día. | Prueba real de cada proveedor registrada en el `Daily` del primer día. |
| **4. Integrar a `main` al menos un PR por día por integrante.** | Reparte la resolución de conflictos y deja tiempo para probar todo junto. | Historial de merges repartido en varios días. |
