# ADR-002: Estructurar el backend como un monolito modular

## Estado
**Aceptado** — 2026-12-01

## Contexto
El proyecto debe ser diseñado, construido y validado por un equipo de **3 integrantes en dos iteraciones de una semana (54 horas netas totales; 27 h por iteración)** ([RN-01](../drivers.md#3-restricciones)) bajo alcance estricto MVP ([RN-04](../drivers.md#3-restricciones)), garantizando consistencia transaccional fuerte para evitar sobreventas ([EAC-02](../drivers.md#eac-02-fiabilidad-y-seguridad-ausencia-de-fallos-e-integridad-de-cupos)) y una instalación reproducible desde cero mediante el `README.md` ([RT-05](../drivers.md#3-restricciones)). Se requiere definir la estructura general de despliegue del backend ([PA-01](../drivers.md#4-preocupaciones-arquitectónicas)).

## Alternativas consideradas

### Opción A: Monolito modular (un único servicio backend organizado por módulos de dominio y puertos)
- **Ventajas:**
  - Transacciones ACID locales en una sola base de datos relacional, simplificando al máximo el control atómico de cupos (`EAC-02`) y cancelaciones (`CU-07`).
  - Un solo proceso backend para ejecutar, depurar, probar y documentar en `README.md`, totalmente viable para 3 personas en 2 semanas (`RN-01`).
  - Los módulos internos (eventos, reservas, pagos, boletas) mantienen bajo acoplamiento y límites claros dentro de `hexagono/`, permitiendo extraer un servicio en el futuro si un escenario medido de escalabilidad lo exigiera.
- **Desventajas:**
  - Escala como unidad completa (todo o nada): si la consulta de cartelera crece 10x, se replica todo el proceso backend.
  - Requiere disciplina en revisiones de código para evitar dependencias cíclicas entre módulos internos.

### Opción B: Arquitectura de microservicios (servicios separados de Eventos, Reservas, Pagos y Notificaciones con BD propia)
- **Ventajas:**
  - Escalado y despliegue independiente por subdominio.
- **Desventajas:**
  - Incompatible con `RN-01` (3 personas en 2 semanas) y `RN-04` (MVP): multiplica infraestructura (API Gateway, múltiples BDs, colas distribuidas, sagas de compensación).
  - Introduce consistencia eventual y complejidad alta para garantizar cero sobreventas (`EAC-02`) y dificulta la sustentación y ejecución local desde cero (`RT-05`).

## Decisión
Se elige la **Opción A: Monolito modular** para el backend, con separación clara de módulos de dominio dentro del núcleo hexagonal y una única unidad de despliegue backend conectada a la base de datos relacional.

Responde directamente a [RN-01](../drivers.md#3-restricciones), [RN-04](../drivers.md#3-restricciones), [EAC-02](../drivers.md#eac-02-fiabilidad-y-seguridad-ausencia-de-fallos-e-integridad-de-cupos) y [RT-05](../drivers.md#3-restricciones).

## Consecuencias

### Positivas
- Transacciones ACID simples y confiables para reservas y pagos sin transacciones distribuidas.
- Despliegue local rápido y reproducible para los 3 integrantes y el docente.
- Menor superficie operativa, concentrando las 54 horas netas en las 10 reglas de negocio y la calidad arquitectónica.

### Negativas y costos aceptados
- **Escalado acoplado:** no es posible escalar de forma independiente el módulo de cartelera respecto al de pagos sin replicar toda la aplicación backend.
- **Fallo compartido:** un error no controlado en el proceso backend afecta tanto la parte de organizador como la de comprador.

### Riesgos y mitigación
- **Riesgo:** Que el monolito modular degenere en un "monolito enmarañado" con dependencias cíclicas entre módulos.
- **Mitigación:** Reglas de frontera y detección de ciclos configuradas en `dependency-cruiser` y revisadas en cada PR ([checklist-pr.md](../equipo/checklist-pr.md)).

### Vistas afectadas
- [Vista de desarrollo (03-desarrollo.md)](../vistas/03-desarrollo.md)
- Vista de procesos (`02-procesos.md` — Iteración 1) y Vista física (`04-fisica.md` — Iteración 1)
