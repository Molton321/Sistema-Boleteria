# ADR-008: Modelar el tiempo como un puerto Reloj con adaptadores RelojSistema y RelojControlable

## Estado
**Aceptado** — 2026-12-01

## Contexto
Tres reglas de negocio críticas dependen directamente del tiempo actual ([RN-02](../drivers.md#3-restricciones)):
1. Las reservas apartan cupos exactamente por **10 minutos** y el plazo sigue corriendo aunque el pago esté pendiente (`CU-04`, `CU-05`).
2. Las **confirmaciones tardías** después del vencimiento o después de la hora de inicio disparan verificación de cupo o reembolso automático (`CU-06`, [EAC-03](../drivers.md#eac-03-fiabilidad-tolerancia-a-fallos-en-confirmación-tardía-y-cancelaciones)).
3. Desde la **hora de inicio del evento** se cierran nuevas reservas y pagos (`RNeg-10`).

La guía del proyecto impone explícitamente que **el tiempo es un puerto** con un reloj del sistema y un reloj controlable para demostrar el vencimiento de reservas y el cierre de venta sin esperar ([RT-04](../drivers.md#3-restricciones), [PA-04](../drivers.md#4-preocupaciones-arquitectónicas)).

## Alternativas consideradas

### Opción A: Puerto `Reloj` en el núcleo + `RelojSistema` y `RelojControlable` seleccionados por `CLOCK_MODE` en `.env` + barra de control en UI
- **Descripción:** El núcleo define la interfaz `Reloj` (`ahora(): Date`). Se prohíbe invocar `new Date()` o `Date.now()` para obtener la hora actual dentro de `hexagono/`. En `adaptadores/salida/reloj/` coexisten `RelojSistema` (hora real del servidor) y `RelojControlable` (mantiene una hora simulada o desplazamiento configurable). La variable `CLOCK_MODE=system|controllable` decide cuál inyecta `main.ts`. Cuando `CLOCK_MODE=controllable`, el adaptador HTTP habilita endpoints dedicados (`/api/reloj`) y el frontend muestra una barra superior para consultar la hora actual del sistema, adelantar minutos (ej. `+5 min`, `+11 min`) o fijar una fecha/hora exacta.
- **Ventajas:**
  - Cumple estrictamente `RT-04`: el núcleo es 100 % determinista respecto al tiempo.
  - Permite demostrar en segundos durante la sustentación el vencimiento a 10 min, la liberación de cupo, la confirmación tardía y el cierre de ventas a la hora de inicio.
  - En producción (`CLOCK_MODE=system`), los endpoints y controles de manipulación de reloj quedan completamente deshabilitados.
- **Desventajas:**
  - Requiere inyectar el puerto `Reloj` en casi todos los casos de uso y repositorios que consultan reservas vigentes (`expires_at > reloj.ahora()`).
  - Las consultas SQL de cupo disponible deben recibir el instante `ahora` como parámetro desde el núcleo en lugar de usar `NOW()` de PostgreSQL.

### Opción B: Reloj controlable solo por CLI/API sin controles en la interfaz web
- **Ventajas:**
  - Menos componentes en el frontend.
- **Desventajas:**
  - Hace más lenta y propensa a errores la demostración en vivo frente al docente al alternar entre navegador y `curl`/Postman (`RT-05`).

### Opción C: Usar `new Date()` y `NOW()` de PostgreSQL con un parámetro "tiempo de vencimiento = 10 segundos"
- **Ventajas:**
  - Menos código de inyección.
- **Desventajas:**
  - Viola directamente la restricción no negociable `RT-04` (el tiempo debe ser un puerto con reloj del sistema y reloj controlable) y altera la regla de negocio de 10 minutos (`RN-02`).

## Decisión
Se elige la **Opción A**: puerto `Reloj` en `hexagono/puertos/salida/reloj.ts`, adaptadores `RelojSistema` y `RelojControlable` elegidos por `CLOCK_MODE` en `.env`, paso explícito de `ahora` a las consultas SQL (sin usar `NOW()` de BD para reglas de negocio), y barra de control en la UI activa únicamente cuando `CLOCK_MODE=controllable`.

Responde a [RT-04](../drivers.md#3-restricciones), [EAC-03](../drivers.md#eac-03-fiabilidad-tolerancia-a-fallos-en-confirmación-tardía-y-cancelaciones), [PA-04](../drivers.md#4-preocupaciones-arquitectónicas) y [PA-05](../drivers.md#4-preocupaciones-arquitectónicas).

## Consecuencias

### Positivas
- Demostración en vivo rápida, limpia y verificable de todos los escenarios temporales sin esperar 10 minutos.
- Reglas temporales 100 % reproducibles en la validación escenario por escenario (`validacion.md`).

### Negativas y costos aceptados
- **Prohibición de `NOW()` en reglas SQL:** todas las consultas que determinan si una reserva sigue vigente deben recibir el timestamp desde `reloj.ahora()`.
- **Superficie adicional de endpoints en modo controlable:** requiere garantizar que `/api/reloj` devuelva HTTP 403/404 si `CLOCK_MODE=system`.

### Riesgos y mitigación
- **Riesgo:** Que una consulta o entidad use accidentalmente `new Date()` o `NOW()` rompiendo el reloj controlable.
- **Mitigación:** Regla explícita en `AGENTS.md`, verificación en [checklist-pr.md](../equipo/checklist-pr.md) y validación obligatoria con `RelojControlable` en `CU-04` y `CU-06`.

### Vistas afectadas
- [Vista de desarrollo (03-desarrollo.md)](../vistas/03-desarrollo.md)
- Vista de procesos (`02-procesos.md`) y secuencias `cu04`, `cu06` (Iteración 1)
