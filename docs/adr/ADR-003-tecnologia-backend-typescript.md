# ADR-003: Usar TypeScript con Node.js y Express para el backend

## Estado
**Propuesto** — 2026-12-01  
*(Estado provisional en Etapa 1 para permitir ajustes tras la revisión de la propuesta del equipo antes de iniciar la Etapa 2.)*

## Contexto
El proyecto requiere elegir una tecnología para el backend y el núcleo del sistema que soporte la arquitectura hexagonal ([RT-01](../drivers.md#3-restricciones)), permita verificar formalmente la regla de dependencia ([EAC-01](../drivers.md#eac-01-mantenibilidad-modularidad-y-modificabilidad)), ofrezca buena productividad para un equipo de **3 personas en 2 semanas** ([RN-01](../drivers.md#3-restricciones)), responda en menos de 2 s en operaciones con I/O hacia BD y servicios externos ([EAC-04](../drivers.md#eac-04-eficiencia-de-desempeño-comportamiento-temporal)) y facilite integraciones HTTP con ePayco Sandbox, Resend y generación de códigos QR ([RT-06](../drivers.md#3-restricciones)).

## Alternativas consideradas

### Opción A: TypeScript + Node.js (Express como adaptador HTTP delgado)
- **Ventajas:**
  - **Lenguaje unificado con el frontend (TypeScript):** elimina el cambio de contexto entre lenguajes para 3 desarrolladores en 2 semanas (`RN-01`) y facilita que cualquier integrante explique y modifique backend o frontend en la sustentación individual de 15 minutos.
  - **Interfaces en tiempo de compilación:** los puertos de entrada/salida (`interface`) y DTOs se validan estáticamente con `tsc --strict` sin introducir dependencias externas dentro de `hexagono/`.
  - **Conformidad arquitectónica automatizable:** compatibilidad nativa con `dependency-cruiser` (herramienta de referencia en la presentación 3 del curso) para bloquear imports prohibidos y ciclos.
  - **Ecosistema maduro para las integraciones del proyecto:** SDK oficial de `resend`, soporte nativo de `crypto` para códigos aleatorios de boletas (`EAC-05`), librería liviana `qrcode` para imágenes QR y cliente `pg` para PostgreSQL.
  - **Express aislado:** funciona estrictamente como adaptador en `adaptadores/entrada/http/` sin decoradores ni anotaciones que contaminen el núcleo.
- **Desventajas:**
  - Los tipos de TypeScript se borran en tiempo de ejecución, por lo que la validación de payloads HTTP entrantes requiere validación explícita en el adaptador HTTP (p. ej. esquemas `zod` en el adaptador).
  - Menor rendimiento en cálculos intensivos de CPU frente a lenguajes compilados (aunque este sistema es predominantemente I/O).

### Opción B: Python 3.12 + FastAPI
- **Ventajas:**
  - Alineado con los ejemplos teóricos de clase (`ABC`, `@dataclass`, `import-linter`) y sintaxis muy legible.
- **Desventajas:**
  - Introduce dos lenguajes y dos ecosistemas de herramientas distintos entre backend (Python) y frontend (TypeScript), aumentando el costo de coordinación y mantenimiento para un equipo de 3 personas en 2 semanas (`RN-01`).

### Opción C: Java 21 + Spring Boot
- **Ventajas:**
  - Tipado estático fuerte en tiempo de compilación y ejecución, soporte de `ArchUnit`.
- **Desventajas:**
  - Mayor ceremonia y boilerplate para un MVP de 2 semanas con 3 personas (`RN-01`, `RN-04`); además, las anotaciones de Spring/JPA tienden a filtrarse hacia el dominio si no se agregan múltiples capas de mapeo manual.

## Decisión
Se propone elegir la **Opción A: TypeScript + Node.js con Express** (aislado únicamente en `adaptadores/entrada/http/`) y **`dependency-cruiser`** para verificar la regla de dependencia.

La decisión se ancla en [RN-01](../drivers.md#3-restricciones) (unificación de lenguaje para equipo de 3 personas), [RT-01](../drivers.md#3-restricciones) / [EAC-01](../drivers.md#eac-01-mantenibilidad-modularidad-y-modificabilidad) (puertos tipados estáticamente y validación automática del grafo de imports sin contaminar el dominio), [EAC-04](../drivers.md#eac-04-eficiencia-de-desempeño-comportamiento-temporal) (I/O no bloqueante) y [RT-06](../drivers.md#3-restricciones) (integración directa con ePayco y Resend).

## Consecuencias

### Positivas
- Un solo lenguaje (TypeScript) en backend, frontend y script de datos demo.
- Verificación automática de fronteras hexagonales mediante `npx depcruise` en cada PR.
- Arranque rápido y documentación simple de instalación en `README.md`.

### Negativas y costos aceptados
- **Validación en tiempo de ejecución:** el adaptador HTTP debe validar explícitamente tipos y campos de entrada (los tipos TS no existen en runtime).
- **Paso de compilación/transpilación:** requiere configurar `tsconfig.json` y ejecución con `tsx`/`tsc` para el entorno local.

### Riesgos y mitigación
- **Riesgo:** Importar accidentalmente `express` o `pg` en `hexagono/` o usar `any` debilitando los contratos de puertos.
- **Mitigación:** Activar `"strict": true` en `tsconfig.json` y regla prohibitoria en `.dependency-cruiser.cjs` verificada en cada PR.

### Vistas afectadas
- [Vista de desarrollo (03-desarrollo.md)](../vistas/03-desarrollo.md)
- Vista de procesos (`02-procesos.md` — Iteración 1)
