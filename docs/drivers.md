# Drivers arquitectónicos: Sistema de Boletería para Eventos Culturales de la Universidad

Este documento identifica el subconjunto de requerimientos que moldean la arquitectura del sistema (casos de uso primarios, escenarios de atributos de calidad bajo **ISO/IEC 25010:2023**, restricciones formalizadas y preocupaciones arquitectónicas), su matriz de priorización y la tabla de escenarios `+1`.

---

## 1. Casos de uso y casos de uso primarios

| ID | Caso de uso | Actor | ¿Primario? | Justificación | Se especifica en |
| :--- | :--- | :--- | :---: | :--- | :--- |
| **CU-01** | Gestionar evento y localidades en borrador | Organizador | No | Habilitador CRUD con validación de estado borrador y localidades en COP; no exige integraciones externas ni concurrencia crítica. | [specs/001-gestionar-evento-borrador](../specs/001-gestionar-evento-borrador/spec.md) |
| **CU-02** | Publicar evento en cartelera | Organizador | No | Transición de estado (`BORRADOR` → `PUBLICADO`) que bloquea edición de localidades; lógica contenida en el dominio. | [specs/002-publicar-evento](../specs/002-publicar-evento/spec.md) |
| **CU-03** | Consultar cartelera y cupo disponible | Comprador | No | Lectura de eventos publicados y cálculo de cupo disponible sobre datos ya estructurados; cubre el rendimiento base (`EAC-04`). | [specs/003-consultar-cartelera](../specs/003-consultar-cartelera/spec.md) |
| **CU-04** | Reservar boletas con cálculo de tarifa SIA | Comprador | **Sí** | **Razón de ser + Complejidad técnica + Atributo crítico:** ejercita concurrencia de cupos (`EAC-02`), consulta al SIA (50 %/30 % en 1 boleta/evento), límite de 4 boletas, puerto `Reloj` (10 min y cierre de venta) y desempeño (`EAC-04`). | [specs/004-reservar-boletas](../specs/004-reservar-boletas/spec.md) |
| **CU-05** | Pagar reserva y emitir boletas con código QR | Comprador | **Sí** | **Razón de ser + Riesgo técnico + Atributo crítico:** integra pasarela de pago intercambiable (`EAC-01`, `RT-02`), maneja estados `aprobado`/`rechazado`/`pendiente` sin doble pago, emite boletas con código aleatorio no consecutivo + QR (`EAC-05`) y notifica por mensajería intercambiable. | [specs/005-pagar-reserva-boletas](../specs/005-pagar-reserva-boletas/spec.md) |
| **CU-06** | Procesar confirmación tardía de pago | Pasarela de pago / Sistema | **Sí** | **Riesgo técnico + Atributo crítico:** gestiona confirmaciones que llegan tras el vencimiento de 10 min verificando cupo y hora de inicio con `Reloj`, o disparando reembolso automático y notificación (`EAC-03`). | [specs/006-confirmacion-tardia](../specs/006-confirmacion-tardia/spec.md) |
| **CU-07** | Cancelar evento publicado con reembolsos | Organizador | **Sí** | **Complejidad técnica + Integración multi-adaptador:** retira evento de cartelera, anula reservas vigentes, ejecuta reembolsos **por el mismo medio de pago** original de cada compra y notifica a todos los compradores. | [specs/007-cancelar-evento](../specs/007-cancelar-evento/spec.md) |
| **CU-08** | Consultar mis reservas y boletas con QR | Comprador | No | Consulta de información ya persistida identificada por documento/correo sin contraseña; no impone nueva estructura. | *(no construido en `v1.0` — diferido por priorización/capacidad, Issue `#12`)* |
| **CU-09** | Autenticar organizador | Organizador | No | Mecanismo estándar de inicio de sesión JWT (`PA-02`, `EAC-05`) para proteger la parte de administración; bajo riesgo estructural. | [specs/009-autenticar-organizador](../specs/009-autenticar-organizador/spec.md) |

---

## 2. Escenarios de atributos de calidad

Especificados bajo el modelo **ISO/IEC 25010:2023** y las seis partes de Bass, Clements y Kazman.

### EAC-01: Mantenibilidad (modularidad y modificabilidad)

| Parte | Pregunta | Contenido |
| :--- | :--- | :--- |
| **1. Fuente del estímulo** | ¿Quién o qué lo provoca? | El equipo de desarrollo (o el docente en evaluación) solicita cambiar la pasarela de pago activa (`Stripe Test Mode` ↔ `Pasarela Simulada`) o el servicio de mensajería activo (`Resend` ↔ `SMTP / Nodemailer`). |
| **2. Estímulo** | ¿Qué ocurre? | Se agrega el nuevo adaptador externo y se cambia la variable de entorno en `.env` para activar el nuevo proveedor. |
| **3. Artefacto** | ¿Sobre qué parte? | El núcleo del sistema (`src/backend/hexagono/`), los adaptadores de salida y la configuración de arranque. |
| **4. Entorno** | ¿En qué condiciones? | Tiempo de desarrollo y despliegue del sistema (Iteración 2 y demostración final). |
| **5. Respuesta** | ¿Qué debe hacer el sistema? | El sistema opera con el nuevo proveedor sin editar código del dominio ni de los casos de uso; cambiar entre proveedores ya implementados no requiere editar ningún archivo de código. |
| **6. Medida de respuesta** | ¿Cómo se verifica? | **0 archivos modificados dentro de `src/backend/hexagono/` en el historial de Git; 0 violaciones reportadas por `dependency-cruiser`; cambio efectivo entre adaptadores configurados en menos de 2 minutos editando únicamente `.env` y reiniciando.** |

**Escenario redactado.** Cuando el equipo integra una nueva pasarela de pago o servicio de mensajería y cambia la configuración activa en `.env`, el sistema adopta el nuevo proveedor con **0 archivos modificados dentro de `src/backend/hexagono/`**, **0 violaciones de dependencia** y activación en **menos de 2 minutos** sin editar código fuente.

**Traza:** `OB-03`, `ST-01`, `ST-04`, `ST-05`, `RT-01`, `RT-02`, `RT-06`, `CU-05`, `CU-07`.

---

### EAC-02: Fiabilidad y Seguridad (ausencia de fallos e integridad de cupos)

| Parte | Pregunta | Contenido |
| :--- | :--- | :--- |
| **1. Fuente del estímulo** | ¿Quién o qué lo provoca? | Múltiples compradores (estudiantes, egresados y público general) operando en paralelo. |
| **2. Estímulo** | ¿Qué ocurre? | Llegan 20 solicitudes simultáneas de reserva por 1 a 4 boletas cuando una localidad tiene únicamente 4 cupos disponibles. |
| **3. Artefacto** | ¿Sobre qué parte? | El caso de uso `ReservarBoletas` (`CU-04`) y el adaptador de persistencia relacional (`RepositorioReservas` / `RepositorioEventos`). |
| **4. Entorno** | ¿En qué condiciones? | Operación normal en apertura de boletería de un evento popular (hasta 30 usuarios concurrentes, `S-05`). |
| **5. Respuesta** | ¿Qué debe hacer el sistema? | Serializa la verificación y descuento de cupo dentro de una transacción ACID con bloqueo por fila, acepta únicamente reservas que quepan en el cupo real y rechaza las excedentes con mensaje claro. |
| **6. Medida de respuesta** | ¿Cómo se verifica? | **0 sobreventas (`cupo_disponible >= 0` en el 100 % de las transacciones verificadas en BD); suma de boletas pagadas + reservas vigentes <= aforo de la localidad en el 100 % de los casos.** |

**Escenario redactado.** Cuando 20 compradores solicitan reservas simultáneas sobre los últimos 4 cupos de una localidad en apertura de venta, el sistema coordina la transacción atómicamente logrando **0 sobreventas (`cupo_disponible >= 0` en el 100 % de las transacciones)** y rechazando controladamente toda solicitud excedente.

**Traza:** `OB-01`, `ST-01`, `ST-02`, `ST-03`, `RT-03`, `RN-02`, `R-05`, `CU-04`.

---

### EAC-03: Fiabilidad (tolerancia a fallos en confirmación tardía y cancelaciones)

| Parte | Pregunta | Contenido |
| :--- | :--- | :--- |
| **1. Fuente del estímulo** | ¿Quién o qué lo provoca? | La pasarela de pago configurada (`Stripe Test Mode` o `Pasarela Simulada`). |
| **2. Estímulo** | ¿Qué ocurre? | Envía una confirmación de pago `APROBADO` después de transcurridos los 10 minutos de vencimiento de la reserva (cuando ya no queda cupo disponible o cuando ya pasó la hora de inicio del evento). |
| **3. Artefacto** | ¿Sobre qué parte? | El caso de uso `ProcesarConfirmacionPago` (`CU-06`), el puerto `Reloj`, el puerto `PasarelaPago` y `ServicioMensajeria`. |
| **4. Entorno** | ¿En qué condiciones? | Operación normal o simulación con `RelojControlable` adelantado > 10 minutos o posterior a la hora de inicio del evento. |
| **5. Respuesta** | ¿Qué debe hacer el sistema? | Verifica vigencia, cupo y hora actual vía `Reloj`; si aún hay cupo y no inició el evento confirma la compra y emite boletas; de lo contrario, marca el pago como reembolsado, dispara el reembolso automático por la misma pasarela y notifica al comprador. |
| **6. Medida de respuesta** | ¿Cómo se verifica? | **100 % de confirmaciones tardías sin cupo o post-inicio disparan reembolso automático y notificación registrada; 0 pagos aprobados quedan sin boleta emitida ni reembolso registrado.** |

**Escenario redactado.** Cuando una pasarela externa confirma un pago aprobado tras vencer los 10 minutos de reserva sin cupo disponible o después del inicio del evento, el sistema ejecuta el reembolso automático por la misma pasarela y notifica al comprador en el **100 % de los casos**, garantizando **0 pagos aprobados sin boleta ni reembolso**.

**Traza:** `OB-05`, `ST-01`, `ST-03`, `ST-07`, `RT-04`, `RN-02`, `R-02`, `CU-06`.

---

### EAC-04: Eficiencia de desempeño (comportamiento temporal)

| Parte | Pregunta | Contenido |
| :--- | :--- | :--- |
| **1. Fuente del estímulo** | ¿Quién o qué lo provoca? | Un comprador desde el navegador web. |
| **2. Estímulo** | ¿Qué ocurre? | Consulta la cartelera de eventos publicados o registra una reserva (incluyendo consulta de descuento al SIA). |
| **3. Artefacto** | ¿Sobre qué parte? | El adaptador HTTP, `ConsultarCartelera` (`CU-03`), `ReservarBoletas` (`CU-04`), `RepositorioPostgreSQL` y `AdaptadorSIASimulado`. |
| **4. Entorno** | ¿En qué condiciones? | Operación normal con hasta 30 usuarios concurrentes (`S-05`) y al menos 20 eventos cargados en base de datos. |
| **5. Respuesta** | ¿Qué debe hacer el sistema? | Calcula el cupo disponible, aplica las reglas de tarifa SIA y devuelve la cartelera o la reserva confirmada con tiempo límite. |
| **6. Medida de respuesta** | ¿Cómo se verifica? | **Tiempo de respuesta menor a 2 segundos en el 95 % de las solicitudes de cartelera y creación de reserva.** |

**Escenario redactado.** Cuando un comprador consulta la cartelera o crea una reserva con validación en el SIA en operación normal con hasta 30 usuarios concurrentes, el sistema responde en **menos de 2 segundos en el 95 % de las solicitudes**.

**Traza:** `OB-02`, `OB-04`, `ST-03`, `S-05`, `CU-03`, `CU-04`.

---

### EAC-05: Seguridad (autenticidad e integridad de acceso y boletas)

| Parte | Pregunta | Contenido |
| :--- | :--- | :--- |
| **1. Fuente del estímulo** | ¿Quién o qué lo provoca? | Un usuario no autenticado o comprador intentando invocar operaciones administrativas o adivinar códigos de boletas. |
| **2. Estímulo** | ¿Qué ocurre? | Envía una petición HTTP a crear, editar, publicar o cancelar un evento sin token JWT válido de organizador, o intenta predecir el código de una boleta emitida. |
| **3. Artefacto** | ¿Sobre qué parte? | Adaptador HTTP (middleware de autenticación), `AutenticarOrganizador` (`CU-09`) y generación de boletas en `PagarReserva` (`CU-05`). |
| **4. Entorno** | ¿En qué condiciones? | Operación normal en red web. |
| **5. Respuesta** | ¿Qué debe hacer el sistema? | Rechaza toda operación administrativa sin JWT válido con estado HTTP 401/403 sin alterar datos, y genera cada código de boleta con entropía criptográfica (no consecutivo). |
| **6. Medida de respuesta** | ¿Cómo se verifica? | **100 % de peticiones administrativas sin JWT válido rechazadas con HTTP 401/403; 100 % de códigos de boleta únicos, aleatorios y no consecutivos (mínimo 128 bits de entropía / UUIDv4 o token criptográfico).** |

**Escenario redactado.** Cuando un actor sin JWT válido de organizador intenta gestionar, publicar o cancelar un evento, el sistema rechaza el **100 % de los intentos con HTTP 401/403**, y el **100 % de las boletas emitidas** llevan códigos únicos no consecutivos de alta entropía.

**Traza:** `OB-01`, `OB-05`, `ST-02`, `ST-05`, `S-01`, `RN-02`, `CU-05`, `CU-09`.

---

## 3. Restricciones

Conservan exactamente los IDs definidos en [vision.md](vision.md#5-restricciones) agregando tipo e impacto arquitectónico esperado.

| ID | Restricción | Tipo | Origen | Impacto arquitectónico esperado |
| :--- | :--- | :--- | :--- | :--- |
| **RT-01** | Estilo arquitectónico justificado en ADR (Hexagonal vs. Clean); núcleo independiente de frameworks, BD y proveedores. | Técnica | Docente / Guía del proyecto | Obliga a separar `hexagono/` de `adaptadores/`, definir puertos en el núcleo y validar grafo de imports (`ADR-001`). |
| **RT-02** | Intercambiar pasarela de pago y servicio de mensajería solo agregando adaptadores y editando `.env`, sin modificar el núcleo en Git. | Técnica | Docente / Guía del proyecto | Obliga a puertos `PasarelaPago` y `ServicioMensajeria` + fábrica de composición dirigida por variables de entorno (`ADR-006`, `ADR-010`, `ADR-011`, `ADR-007`). |
| **RT-03** | Persistencia en base de datos relacional justificada en ADR. | Técnica | Docente / Guía del proyecto | Descarta bases documentales NoSQL; obliga a esquema relacional con integridad referencial y transacciones ACID (`ADR-005`). |
| **RT-04** | El tiempo es un puerto con `RelojSistema` y `RelojControlable`. | Técnica | Docente / Guía del proyecto | Prohíbe `new Date()`/`Date.now()` directos dentro del núcleo; obliga a inyectar puerto `Reloj` en todos los casos de uso temporales (`ADR-008`). |
| **RT-05** | Interfaz web funcional (organizador y comprador) conectada al mismo núcleo + script demo (con SIA simulado) + `README.md` desde cero. | Técnica | Docente / Guía del proyecto | Obliga a separar cliente web SPA desacoplado de la API REST, adaptador CLI para seed y contenedor reproducible (`ADR-004`, `ADR-009`). |
| **RT-06** | Integrar **Stripe (Test Mode)** como pasarela principal y **Pasarela Simulada** como segunda pasarela configurable y respaldo operativo (`ADR-010`, `ADR-011`), y **Resend** + **SMTP / Nodemailer** en mensajería (`ADR-007`), intercambiables por `.env`. *(Actualizada el 09/12/2026 desde ePayco/Wompi por requisitos de datos de negocio no disponibles.)* | Técnica | Equipo de desarrollo | Obliga a soportar webhooks/validación por referencia externa (Stripe) y simulación determinista local (respaldo), registro del proveedor original en cada pago y límites de Resend (`ADR-010`, `ADR-011`, `ADR-007`). |
| **RN-01** | Equipo de 3 integrantes en 2 iteraciones de 1 semana (54 h netas totales; 27 h/iteración), roles TSPi con dobles asignaciones explícitas. | Negocio | Curso / Equipo | Descarta microservicios y complejidad distribuida; obliga a monolito modular y lenguaje unificado TypeScript (`ADR-002`, `ADR-003`, `ADR-004`). |
| **RN-02** | Cumplimiento estricto de las 10 reglas de negocio de boletería cultural. | Negocio | Universidad / Guía | Modela invariantes ricas en el dominio (`Evento`, `Reserva`, `Pago`, `PoliticaTarifa`) y transacciones atómicas de cupo. |
| **RN-03** | Desarrollo SDD (*spec-anchored*), 4 archivos/CU, 1 commit/tarea y GitHub Projects con sub-issues <= 4 h. | Negocio | Docente / Guía | Obliga a estructura `AGENTS.md`, `prompts/`, `specs/NNN-nombre/` y trazabilidad estricta de IDs. |
| **RN-04** | Alcance estrictamente MVP y presupuesto cero para licencias. | Negocio | Equipo / Académica | Selecciona tecnologías open source (Node/TS, React, PostgreSQL) y cuentas sandbox/gratuitas. |

---

## 4. Preocupaciones arquitectónicas

| ID | Preocupación | Qué hay que decidir | Por qué importa en este sistema |
| :--- | :--- | :--- | :--- |
| **PA-01** | Estructura general y aislamiento del núcleo | ¿Monolito modular o microservicios? ¿Hexagonal o Clean Architecture? ¿Cómo verificar la regla de dependencia? | Evita deuda técnica arquitectónica y es el 30 % de la evaluación (`ADR-001`, `ADR-002`). |
| **PA-02** | Acceso y seguridad diferenciada por actor | ¿Cómo proteger al Organizador mientras el Comprador opera sin contraseña? | Garantiza `EAC-05` sin romper `RNeg-03` (`ADR-009`). |
| **PA-03** | Manejo unificado de errores de dominio | ¿Cómo distinguir errores de negocio (cupo agotado, reserva vencida, pago pendiente) de fallos técnicos (BD, pasarela)? | Mantiene el dominio limpio de códigos HTTP; el `AdaptadorHttp` traduce excepciones tipadas a 400/401/404/409/422/502. |
| **PA-04** | Control determinista del tiempo | ¿Cómo alternar entre hora real y reloj controlable y exponer su avance para demostración? | Indispensable para demostrar vencimiento a 10 min, confirmación tardía y cierre de ventas sin esperar (`ADR-008`). |
| **PA-05** | Configuración externa y composición | ¿Cómo seleccionar adaptadores de pasarela, mensajería y reloj al arrancar sin editar código? | Garantiza `RT-02` y `EAC-01` mediante `.env` leído únicamente en `configuracion/` y `main.ts`. |
| **PA-06** | Datos de demostración y observabilidad | ¿Cómo cargar un estado reproducible (organizador, eventos, SIA simulado) y auditar eventos críticos (pagos/reembolsos)? | Exigido por `RT-05` y vital para diagnosticar webhooks y validar escenarios en `validacion.md`. |

---

## 5. Matriz de priorización

### Alta importancia, alta dificultad: atender primero
- `CU-04` (Reservar boletas con SIA y cupo atómico), `CU-05` (Pagar reserva y emitir boletas QR), `CU-06` (Confirmación tardía), `CU-07` (Cancelar evento con reembolso por mismo medio)
- `EAC-01` (Modificabilidad sin tocar núcleo), `EAC-02` (Cero sobreventa concurrente), `EAC-03` (Tolerancia a confirmación tardía)
- `RT-01`, `RT-02`, `RT-04`, `RT-06`, `PA-01`, `PA-04`, `PA-05`

### Alta importancia, baja dificultad: hacer ya
- `CU-01` (Evento borrador), `CU-02` (Publicar evento), `CU-03` (Cartelera), `CU-09` (Autenticar organizador)
- `EAC-04` (Desempeño < 2 s), `EAC-05` (Autenticidad JWT y códigos no consecutivos)
- `RT-03`, `RT-05`, `RN-01`, `RN-02`, `RN-03`, `RN-04`, `PA-02`, `PA-03`, `PA-06`

### Baja importancia, baja dificultad: hacer si sobra tiempo
- `CU-08` (Consultar mis reservas y boletas con QR — registrado en el backlog como Issue `#12`; **no construido en `v1.0`** por capacidad del equipo de 3 personas en 2 semanas, priorizando los 4 casos de uso primarios, `IT-04`/`IT-05`/`IT-06` y la entrega directa de boletas con QR en pantalla con descarga PNG y correo en `CU-05`)

### Baja importancia, alta dificultad: cuestionar
- *(Ningún ítem dentro del alcance MVP; funcionalidades como mapa gráfico de sillas numeradas o reportería BI fueron descartadas explícitamente en [vision.md](vision.md#3-alcance).)*

---

## 6. Escenarios (+1)

Inventario de los diagramas de secuencia arquitectónicos que recorren y validan las cuatro vistas `4+1` y los escenarios de calidad (`EAC-01` a `EAC-05`), versionados en PlantUML dentro de `docs/diagramas/secuencias/`.

| ID | Escenario | Origen | Por qué es escenario | Archivo en `docs/diagramas/secuencias/` |
| :--- | :--- | :--- | :--- | :--- |
| **ESC-01** | Reservar boletas con tarifa SIA y control de cupo | `CU-04` | Caso de uso primario. Valida consulta SIA, bloqueo de cupo atómico (`EAC-02`), tiempo de respuesta (`EAC-04`) y puerto `Reloj` (10 min y cierre de venta). | [cu04-reservar-boletas.puml](diagramas/secuencias/cu04-reservar-boletas.puml) |
| **ESC-02** | Pagar reserva con pasarela intercambiable y emitir boletas QR | `CU-05` | Caso de uso primario. Valida integración desacoplada con pasarela y mensajería (`EAC-01`), estados `aprobado`/`rechazado`/`pendiente` sin doble pago y generación de códigos aleatorios + QR (`EAC-05`). | [cu05-pagar-reserva-boletas.puml](diagramas/secuencias/cu05-pagar-reserva-boletas.puml) |
| **ESC-03** | Procesar confirmación tardía de pago tras vencimiento | `CU-06` | Caso de uso primario. Evidencia el cumplimiento de `EAC-03`: verificación de cupo y hora de inicio con `Reloj`, o reembolso automático y notificación. | [cu06-confirmacion-tardia.puml](diagramas/secuencias/cu06-confirmacion-tardia.puml) |
| **ESC-04** | Cancelar evento publicado con reembolsos por el mismo medio | `CU-07` | Caso de uso primario. Evidencia la orquestación multi-adaptador: protección JWT (`EAC-05`), anulación de reservas vigentes, resolución del proveedor original de cada pago para reembolso y notificación masiva. | [cu07-cancelar-evento.puml](diagramas/secuencias/cu07-cancelar-evento.puml) |
