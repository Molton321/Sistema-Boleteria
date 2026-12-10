# Prompt 5 — Fase 5: Validar (`validacion.md`)

## Entradas obligatorias
Lee únicamente:
1. `AGENTS.md`
2. `docs/arquitectura.md`
3. `specs/<NNN-nombre>/spec.md`, `plan.md` y `tasks.md`
4. El código implementado en `src/` correspondiente a este caso de uso

## Tarea
Genera el informe `specs/<NNN-nombre>/validacion.md` con una auditoría estricta y honesta:
1. **Tabla de validación por escenario:** una fila por cada escenario de `spec.md` con columnas:
   `| Escenario | Resultado (Cumple / No cumple) | Evidencia verificable |`
   - La evidencia debe ser real y concreta (archivo/línea verificada, petición/respuesta HTTP, registro en PostgreSQL, salida del reloj controlable, correo Resend / log del adaptador, imagen QR generada).
2. **Verificación de la regla de dependencia:**
   - Resultado real de `npx depcruise` y de `grep -rn "adaptadores\|express\|pg\|stripe\|epayco\|wompi\|resend\|nodemailer" src/backend/hexagono/`.
   - Verificación de uso exclusivo del puerto `Reloj` (0 `new Date()`/`Date.now()` en reglas del núcleo).
3. **Verificación del glosario y Clean Code / SOLID:** confirmar uso de nombres de `docs/arquitectura.md` sección 10 y ausencia de componentes no documentados.
4. **Hallazgos y acciones:** si algún escenario resulta `No cumple`, indicar claramente si el fallo está en el código (requiere nueva tarea en `tasks.md`) o en la especificación (requiere corregir primero `spec.md` y luego el código).

## Reglas estrictas
- **No corrijas ningún archivo de código ni de `spec.md` en esta fase: solo audita y reporta.**
- **No marques `Cumple` sin evidencia comprobable.**
- **Detente al terminar** para revisión y aprobación de **Juan Manuel (Gerente de calidad y proceso)**.
