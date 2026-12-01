# ADR-005: Usar PostgreSQL en Docker Compose para la persistencia relacional

## Estado
**Propuesto** — 2026-12-01  
*(Estado provisional en Etapa 1 para permitir ajustes tras la revisión de la propuesta del equipo antes de iniciar la Etapa 2.)*

## Contexto
El proyecto exige almacenar todos los datos en una **base de datos relacional** justificada en un ADR ([RT-03](../drivers.md#3-restricciones)), garantizar **0 sobreventas** ante múltiples reservas concurrentes sobre los últimos cupos disponibles ([EAC-02](../drivers.md#eac-02-fiabilidad-y-seguridad-ausencia-de-fallos-e-integridad-de-cupos), [RN-02](../drivers.md#3-restricciones)), responder en menos de 2 s en cartelera y reservas ([EAC-04](../drivers.md#eac-04-eficiencia-de-desempeño-comportamiento-temporal)) y permitir levantar el sistema desde cero con el `README.md` ([RT-05](../drivers.md#3-restricciones)) sin costo de licencias ([RN-04](../drivers.md#3-restricciones)). El acceso a la base de datos debe quedar aislado detrás de los puertos de repositorio en `hexagono/puertos/salida/` ([RT-01](../drivers.md#3-restricciones)).

## Alternativas consideradas

### Opción A: PostgreSQL 16 en Docker Compose con adaptador SQL (`pg`) aislado
- **Ventajas:**
  - Transacciones ACID completas con **bloqueo pesimista a nivel de fila (`SELECT ... FOR UPDATE`)** sobre la localidad/evento, garantizando consistencia estricta y 0 sobreventas bajo concurrencia real (`EAC-02`).
  - Restricciones nativas (`CHECK (aforo > 0)`, `UNIQUE (codigo_boleta)`, claves foráneas) que refuerzan la integridad de datos como segunda línea de defensa.
  - Motor relacional open source estándar institucional visto en el curso, levantable en un solo comando (`docker compose up -d`) con migraciones SQL deterministas (`RT-05`, `RN-04`).
  - Usar el driver `pg` con SQL parametrizado y mapeadores explícitos únicamente dentro de `adaptadores/salida/persistencia/` evita filtrar anotaciones o modelos de un ORM al dominio (`RT-01`).
- **Desventajas:**
  - Requiere tener Docker instalado para levantar el contenedor de PostgreSQL en desarrollo/evaluación.
  - Escribir consultas SQL y mapeadores manualmente exige algo más de cuidado que un ORM con generación automática de migraciones.

### Opción B: SQLite embebido en archivo local
- **Ventajas:**
  - Cero dependencias de infraestructura (no requiere Docker ni servidor de BD externo); instalación mínima.
- **Desventajas:**
  - Bloquea la base de datos completa en escrituras concurrentes y carece de bloqueo granular `SELECT ... FOR UPDATE`, debilitando el control de concurrencia de reservas (`EAC-02`) y alejándose de entornos productivos universitarios.

### Opción C: MySQL 8 en Docker Compose
- **Ventajas:**
  - Relacional ACID con soporte de `SELECT ... FOR UPDATE` y contenedores estándar.
- **Desventajas:**
  - No ofrece ventajas sobre PostgreSQL para el modelo de datos del proyecto y cuenta con menor soporte para tipos estrictos de zona horaria (`TIMESTAMPTZ` en `America/Bogota`, `S-06`) y restricciones `CHECK` históricas frente a PostgreSQL.

## Decisión
Se propone elegir la **Opción A: PostgreSQL 16 en Docker Compose** accedido mediante SQL parametrizado (`pg`) y migraciones SQL versionadas, encapsulado exclusivamente en `src/backend/adaptadores/salida/persistencia/`.

Esta elección atiende [RT-03](../drivers.md#3-restricciones), [EAC-02](../drivers.md#eac-02-fiabilidad-y-seguridad-ausencia-de-fallos-e-integridad-de-cupos) (cero sobreventa bajo concurrencia), [EAC-04](../drivers.md#eac-04-eficiencia-de-desempeño-comportamiento-temporal), [RT-01](../drivers.md#3-restricciones) (sin fugas de ORM en el núcleo) y [RN-04](../drivers.md#3-restricciones).

## Consecuencias

### Positivas
- Protección real y verificable contra sobreventa mediante transacciones ACID y bloqueo por fila.
- Esquema relacional explícito y fácil de auditar en la demostración (`validacion.md`) con consultas directas.
- Entorno idéntico en las máquinas de Milton, Juan Manuel, Alejandro y el docente mediante `docker-compose.yml`.

### Negativas y costos aceptados
- **Dependencia de Docker en el equipo local:** quien ejecute el sistema debe contar con Docker (o una instancia local de PostgreSQL configurada en `.env`).
- **Mantenimiento manual de mapeo SQL ↔ Dominio:** cada entidad nueva requiere su mapeo en el adaptador de persistencia y su script SQL de migración.

### Riesgos y mitigación
- **Riesgo:** Bloqueos muertos (*deadlocks*) si dos transacciones adquieren bloqueos en distinto orden.
- **Mitigación:** Adquirir siempre los bloqueos en orden determinista (por `localidad_id`) y mantener las transacciones cortas (sin llamadas HTTP externas dentro de una transacción de BD).

### Vistas afectadas
- [Vista de desarrollo (03-desarrollo.md)](../vistas/03-desarrollo.md)
- Vista de procesos (`02-procesos.md` — Iteración 1) y Vista física (`04-fisica.md` — Iteración 1)
