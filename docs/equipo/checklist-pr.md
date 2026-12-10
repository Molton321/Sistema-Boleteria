# Lista de verificación de Pull Requests y configuración de GitHub Projects

Mantenida por: **Juan Manuel** (Gerente de planeación + Gerente de calidad y proceso) y **Milton** (Gerente de soporte).

---

## 1. Lista de verificación obligatoria para cada Pull Request

Ningún Pull Request se aprueba ni se integra a `main` sin que un integrante **distinto al autor** verifique todos los puntos aplicables:

### Trazabilidad y proceso (SDD + GitHub)
- [ ] La descripción incluye `Closes #<numero>` enlazando al issue o sub-issue del tablero.
- [ ] El título y los mensajes de commit incluyen el ID correspondiente (`CU-xx`, `IT-xx` o `T-xx`).
- [ ] En Etapa 2 (implementación), cada tarea `T-xx` de `tasks.md` corresponde a un commit limpio y la casilla `[x]` quedó marcada en `tasks.md`.
- [ ] Si cambió algún comportamiento observable, `spec.md` se actualizó **en el mismo PR** (*spec-anchored*).
- [ ] Si cambió o se agregó una decisión arquitectónica, se creó el ADR correspondiente en `docs/adr/` (sin editar ADRs ya aceptados).

### Regla de dependencia y arquitectura (30% de la evaluación)
- [ ] **Regla de dependencia limpia:** Ningún archivo dentro del núcleo (`src/backend/hexagono/`) importa archivos de `adaptadores/`, frameworks HTTP (`express`/`fastify`), drivers SQL (`pg`), ni SDKs externos (`stripe`, `epayco`, `wompi`, `resend`, `nodemailer`, etc.).
- [ ] Se ejecutó la verificación de arquitectura (`npx depcruise` y/o `grep`) con **0 violaciones**.
- [ ] Los puertos utilizan únicamente entidades del dominio o DTOs simples (sin objetos `req`/`res` HTTP ni filas crudas de BD).
- [ ] Ninguna clase del núcleo lee la fecha del sistema directamente (`new Date()` / `Date.now()`); todo acceso al tiempo pasa por el puerto `Reloj`.
- [ ] En los PRs de cambio/adición de pasarela o mensajería (`IT-04`, `IT-05`), `git diff --stat` confirma **0 archivos modificados dentro del núcleo**.

### Calidad de código y defensa autoral
- [ ] Clean Code y SOLID aplicados: nombres coherentes con el glosario (`docs/arquitectura.md` sección 10), funciones pequeñas (<= 30 líneas) y responsabilidad única.
- [ ] No se agregó funcionalidad fuera de `spec.md` ni fuera del alcance MVP.
- [ ] El autor entiende todo el código del PR y puede explicarlo y modificarlo en vivo.

---

## 2. Guía de configuración del tablero en GitHub Projects

Configuración estándar alineada con la presentación 8 del curso (*Procesos de desarrollo en equipo*):

1. **Proyecto:** Crear proyecto tipo **Board** llamado `Sistema de Boletería Cultural` vinculado al repositorio `Molton321/Sistema-Boleteria`, con acceso de escritura para los 3 integrantes y acceso de lectura/colaboración para el docente.
2. **Estados del campo `Status` (5 columnas exactas):**
   - `Backlog` *(valor por defecto)*: registrado en el backlog, aún sin iteración asignada.
   - `Por hacer`: planeado para la iteración activa, aún sin empezar.
   - `En curso`: alguien del equipo está trabajando en él.
   - `En revisión`: Pull Request abierto esperando revisión de otro integrante.
   - `Hecho`: validado e integrado en `main`.
3. **Campos personalizados:**
   - `Prioridad` *(Single select)*: `Atender primero`, `Hacer ya`, `Si sobra tiempo`, `Cuestionar` (idénticos a la matriz de `docs/drivers.md`).
   - `Estimación (h)` *(Number)*: horas estimadas (cada sub-issue máximo **4 h**).
   - `Iteración` *(Iteration)*: 2 iteraciones de 1 semana (`Iteración 1`, `Iteración 2`).
4. **Etiquetas del repositorio (`Issues > Labels`):**
   - `caso de uso` (azul)
   - `técnico` (morado)
   - `mejora` (verde — acciones de retrospectiva)
   - `defecto` (rojo)
5. **Vistas guardadas:**
   - Vista tabla `Backlog`: columnas `Title`, `Assignees`, `Status`, `Sub-issues progress`, `Labels`, `Prioridad`, `Estimación (h)`, `Iteración`, ordenada por `Prioridad`.
   - Vista tablero `Iteración 1`: filtro `iteración:"Iteración 1" -status:Backlog` (ocultando la columna `Backlog`).
6. **Automatizaciones (`Workflows`):**
   - Activar `Item closed` → `Status: Hecho`.
   - Configurar `Pull request linked to issue` → `Status: En revisión`.
7. **Seguimiento diario (`Daily`):**
   - Habilitar **GitHub Discussions** y crear la categoría `Daily` para registrar diariamente qué se hizo, qué se hará y qué impedimentos existen.
