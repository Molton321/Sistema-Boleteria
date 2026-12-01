# Prompt 1 — Fase 1: Especificar (`spec.md`)

## Entradas obligatorias
Lee únicamente:
1. `AGENTS.md`
2. `docs/arquitectura.md` (en especial el Glosario en la sección 10)
3. `docs/drivers.md` (la fila del caso de uso correspondiente, sus `EAC` relacionados y restricciones)
4. `docs/vision.md` (para respetar los límites del alcance MVP)

## Tarea
Crea o actualiza el archivo `specs/<NNN-nombre>/spec.md` en formato **Gherkin en español**:
- Comienza con `# language: es` y `# Traza: CU-XX, EAC-XX, ADR-XXX` usando exactamente los IDs de `docs/drivers.md` y `docs/adr/`.
- Incluye la cabecera `Característica:` con rol, acción y beneficio (como historia de usuario).
- Escribe escenarios comprobables con un sí o un no (con datos concretos en pesos COP, tiempos en minutos, estados exactos del glosario):
  - El escenario principal (flujo básico).
  - Todos los flujos alternos y excepciones derivados de las reglas de negocio.
  - Un escenario específico con medida verificable por cada `EAC` que toque este caso de uso.
- Usa el glosario de `docs/arquitectura.md` sección 10 sin introducir sinónimos.
- **No incluyas detalles técnicos** (ni pantallas, ni clases, ni tablas SQL, ni endpoints HTTP: eso va en `plan.md`).

## Reglas estrictas
- **No inventes requisitos:** todo vacío o ambigüedad márcalo explícitamente como `# [NECESITA ACLARACIÓN: pregunta concreta]`.
- **No adelantes fases:** no crees `plan.md`, `tasks.md` ni código.
- **Detente al terminar** y presenta el resumen de escenarios creados y marcas `[NECESITA ACLARACIÓN]` para revisión humana y posterior commit.
