# Vista lógica — Modelo de dominio

Representa las abstracciones clave del dominio del *Sistema de boletería cultural* y las reglas de negocio intrínsecas que existirían independientemente de la tecnología elegida.

---

## 1. Presentación principal

Diagrama UML de modelo de dominio (conceptos del negocio y relaciones, sin tipos técnicos ni métodos de implementación):  
[docs/diagramas/01-logica.puml](../diagramas/01-logica.puml)

> **Convención de lectura:** Las líneas con rombo relleno (`*--`) indican composición (las localidades pertenecen al ciclo de vida de un evento). Las multiplicidades expresan invariantes del negocio (por ejemplo, `1..*` localidades por evento y `0..4` boletas por reserva).

---

## 2. Catálogo de elementos

| Entidad | Qué representa | Atributos clave | Regla de negocio |
| :--- | :--- | :--- | :--- |
| **Organizador** | Persona autorizada de la universidad que administra eventos culturales. | nombre, correo | Solo un organizador autenticado crea, edita, publica o cancela eventos (`EAC-05`, `ADR-009`). |
| **Evento** | Concierto, obra de teatro o conferencia cultural ofrecida por la universidad. | nombre, fecha, hora de inicio, lugar, estado | Estados: `BORRADOR`, `PUBLICADO`, `CANCELADO`. Solo aparece en cartelera en `PUBLICADO`. Al publicarse, sus localidades quedan inmutables. Desde su hora de inicio se cierran reservas y pagos (`RN-02`). |
| **Localidad** | Zona del escenario con capacidad y tarifa propias dentro de un evento. | nombre, aforo, precio COP | `cupo_disponible = aforo - boletas pagadas - boletas en reservas vigentes >= 0` (`EAC-02`). Precio entero en COP (`S-06`). No se modifica tras publicar el evento. |
| **Comprador** | Estudiante, egresado o público general que reserva y compra boletas. | documento, correo, celular, tipo de público | Se identifica sin contraseña (`ADR-009`). Puede tener máximo **4 boletas por evento** (sumando reservas vigentes y boletas pagadas). Su tipo de público proviene del SIA (`ESTUDIANTE` 50 %, `EGRESADO` 30 %, ambos 50 %, `PUBLICO_GENERAL` 0 %) aplicable a máximo 1 boleta por evento (`S-02`). |
| **Reserva** | Apartado temporal de 1 a 4 boletas de un solo evento y una sola localidad. | cantidad de boletas, estado, fecha de creación, fecha de vencimiento, valor total COP, descuento aplicado COP | Estados: `VIGENTE`, `CONFIRMADA`, `VENCIDA`, `ANULADA`. Vence exactamente a los **10 minutos** según el puerto `Reloj` (`ADR-008`), incluso con pago pendiente. Al vencer o anularse, libera el cupo. |
| **Pago** | Intento o transacción de cobro electrónico asociada a una reserva. | referencia externa, proveedor, valor COP, estado, fecha de registro | Estados: `PENDIENTE`, `APROBADO`, `RECHAZADO`, `REEMBOLSADO`. Si está `PENDIENTE`, bloquea nuevos intentos de pago sobre la misma reserva (evita doble pago). Si es `RECHAZADO`, permite reintentar dentro de los 10 min. Guarda el `proveedor` para reembolsar por el mismo medio (`ADR-006`, `ADR-010`, `ADR-011`). |
| **Boleta** | Entrada individual emitida al confirmarse un pago (una por cada cupo reservado). | código único aleatorio, imagen QR, fecha de emisión | Solo existe si el pago fue confirmado. Lleva un código único, aleatorio y no consecutivo (`EAC-05`) y su imagen QR enviada por mensajería (`ADR-007`). |
| **Reembolso** | Devolución electrónica generada sobre un pago aprobado. | proveedor, valor COP, motivo, estado, fecha de solicitud | Se dispara automáticamente ante confirmación tardía sin cupo o posterior a la hora de inicio (`EAC-03`, `CU-06`) y al cancelar un evento (`CU-07`), siempre por el mismo `proveedor` del pago original (`ADR-006`, `ADR-010`, `ADR-011`). |

---

## 3. Justificación (Drivers y ADRs)

- **Casos de uso primarios (`CU-04`, `CU-05`, `CU-06`, `CU-07`):** definen las entidades centrales `Evento`, `Localidad`, `Comprador`, `Reserva`, `Pago`, `Boleta` y `Reembolso`.
- **`EAC-02` y `RN-02`:** la separación entre `Localidad`, `Reserva` (con `fecha de vencimiento`) y `Boleta` permite calcular con exactitud el cupo disponible sin sobreventa.
- **`EAC-03`, `ADR-006`, `ADR-010` y `ADR-011`:** el atributo `proveedor` en `Pago` y la entidad `Reembolso` permiten rastrear y ejecutar reembolsos por el mismo medio de pago (`stripe` o `simulada`) ante confirmaciones tardías o cancelaciones, incluso tras cambiar la pasarela activa en `.env`.
- **`EAC-05` y `ADR-009`:** `Organizador` modela el actor administrativo autenticado y `Comprador` conserva la identificación sin contraseña.
- **`ADR-008` (`RT-04`):** las marcas temporales de `Reserva` y `Evento` se evalúan siempre contra el puerto `Reloj`.

---

## 4. Comportamiento

- En `CU-01` y `CU-02`, un `Organizador` crea un `Evento` en `BORRADOR`, gestiona sus `Localidad`es y lo pasa a `PUBLICADO`.
- En `CU-04`, un `Comprador` crea una `Reserva` en estado `VIGENTE` por 10 minutos aplicando la política de tarifas SIA.
- En `CU-05`, un `Pago` cambia de `PENDIENTE` a `APROBADO` (pasando `Reserva` a `CONFIRMADA` y emitiendo `1..4` `Boleta`s con QR) o a `RECHAZADO` (dejando `Reserva` `VIGENTE`).
- En `CU-06` y `CU-07`, se generan registros de `Reembolso` vinculados al `Pago` original y se notifica al `Comprador`.

---

## 5. Vistas relacionadas

- **[Contexto del sistema (contexto.md)](../contexto.md):** identifica los actores humanos y sistemas externos que operan sobre estas entidades.
- **[Vista de desarrollo (03-desarrollo.md)](03-desarrollo.md):** estas abstracciones viven como entidades y políticas en `src/backend/hexagono/dominio/`.
- **[Vista de procesos (02-procesos.md)](02-procesos.md):** las entidades se persisten en tablas relacionales de `Base de datos PostgreSQL` (`ADR-005`).
- **[Vista física (04-fisica.md)](04-fisica.md):** el contenedor `boleteria-postgres` aloja el esquema relacional y el volumen persistente.
- **Glosario ([arquitectura.md sección 10](../arquitectura.md#10-glosario-lenguaje-ubicuo)):** fija el nombre exacto de cada concepto en el código y en las especificaciones Gherkin.
