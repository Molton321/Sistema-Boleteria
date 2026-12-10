# Contexto del sistema — Marco general (C4 Nivel 1)

Encuadra las cuatro vistas del modelo `4+1` mostrando el **Sistema de Boletería Cultural** como una caja negra, los actores humanos que interactúan con él y los sistemas externos de los que depende, sin exponer detalles internos de implementación.

---

## 1. Presentación principal

Diagrama C4 Nivel 1 (Contexto del sistema):  
[docs/diagramas/contexto.puml](diagramas/contexto.puml)

> **Convención de lectura:** El diagrama trata al sistema en alcance como una única caja negra. Cada flecha indica la acción principal (verbo) y el canal o protocolo de comunicación. Las fronteras con los tres sistemas externos corresponden directamente a los puertos de salida definidos en `ADR-001`, `ADR-006`, `ADR-010`, `ADR-011`, `ADR-007` y `ADR-009`.

---

## 2. Catálogo de elementos

| Elemento | Tipo | Rol o responsabilidad | Interacción con el sistema |
| :--- | :--- | :--- | :--- |
| **Comprador** | Persona | Estudiante, egresado o público general que consulta eventos publicados, reserva de 1 a 4 boletas con descuento SIA, paga y recibe sus boletas QR sin crear contraseña (`RN-02`, `ADR-009`). | Aplicación web (`HTTPS / Web`) y recepción de notificaciones con QR por correo. |
| **Organizador** | Persona | Personal administrativo cultural de la universidad que crea y edita eventos en borrador, los publica (bloqueando localidades) y los cancela con reembolsos (`EAC-05`, `ADR-009`). | Aplicación web administrativa autenticada mediante JWT (`HTTPS / Web`). |
| **Sistema de Boletería Cultural** | Sistema en alcance | Digitaliza la gestión de eventos y la venta de boletería evitando sobreventas (`EAC-02`), aplicando descuentos SIA (`OB-04`), controlando reservas de 10 minutos (`RT-04`) e intercambiando proveedores externos solo por configuración (`RT-02`). | Interactúa con todos los actores y sistemas externos del diagrama. |
| **SIA** | Sistema externo | Sistema de Información Académica que provee la categoría del comprador (`ESTUDIANTE`, `EGRESADO` o `PUBLICO_GENERAL`) por número de documento. En el alcance MVP se simula mediante `AdaptadorSIASimulado` (`RT-05`, `ADR-009`). | Consulta síncrona a través del puerto `ConsultaSIA`. |
| **Pasarela de pago** | Sistema externo | Procesa cobros electrónicos (`APROBADO`, `RECHAZADO`, `PENDIENTE`), permite validar referencias externas, envía confirmaciones asíncronas (incluso tardías) y tramita reembolsos por el mismo medio (`RT-02`, `RT-06`, `ADR-010`, `ADR-011`). Opera **Stripe (Test Mode)** como pasarela principal (`PAYMENT_GATEWAY=stripe`) y **Pasarela Simulada** como segunda pasarela configurable y respaldo operativo (`PAYMENT_GATEWAY=simulada`). | Saliente por `HTTPS / API REST` (Stripe) o adaptador local (simulada), y entrante por `HTTPS / Webhook`. |
| **Servicio de mensajería** | Sistema externo | Entrega al comprador sus boletas con código único e imagen QR, así como avisos de reembolso automático o cancelación de evento (`RT-02`, `RT-06`, `ADR-007`). Opera **Resend** (`MESSAGING_PROVIDER=resend`) y **SMTP / Nodemailer** (`MESSAGING_PROVIDER=nodemailer`) configurables por `.env`. | Saliente por `HTTPS / API REST` (Resend) o `SMTP` (Nodemailer) según `.env`. |

---

## 3. Justificación (Drivers y ADRs)

- **Casos de uso primarios (`CU-04`, `CU-05`, `CU-06`, `CU-07`):** definen exactamente los dos actores humanos (`Comprador` y `Organizador`) y los tres sistemas externos (`SIA`, `Pasarela de pago` y `Servicio de mensajería`).
- **`RT-02`, `RT-06`, `EAC-01`, `ADR-010`, `ADR-011` y `ADR-007`:** `Pasarela de pago` y `Servicio de mensajería` se modelan como sistemas externos genéricos (y no acoplados a un único proveedor) porque el sistema debe cambiar entre Stripe Test Mode / Pasarela Simulada y Resend / SMTP Nodemailer únicamente mediante `.env` sin modificar el núcleo.
- **`RT-05`, `EAC-05` y `ADR-009`:** explica la diferencia de acceso entre `Organizador` (autenticado con JWT) y `Comprador` (sin contraseña), y la existencia de `SIA` como sistema externo simulado en el MVP.
- **Stakeholders (`ST-01`, `ST-02`, `ST-03`, `ST-07`):** responde a la Dirección Cultural y a los responsables de integración con qué actores y servicios externos se conecta el sistema y por qué protocolo.

---

## 4. Comportamiento

Los cuatro escenarios arquitectónicos (`+1`) inician en las fronteras de este diagrama:
- **`ESC-01` ([cu04-reservar-boletas.puml](diagramas/secuencias/cu04-reservar-boletas.puml)):** el `Comprador` solicita una reserva y el sistema consulta al `SIA` para aplicar la tarifa preferencial.
- **`ESC-02` ([cu05-pagar-reserva-boletas.puml](diagramas/secuencias/cu05-pagar-reserva-boletas.puml)):** el `Comprador` paga una reserva a través de la `Pasarela de pago` y recibe sus boletas QR mediante el `Servicio de mensajería`.
- **`ESC-03` ([cu06-confirmacion-tardia.puml](diagramas/secuencias/cu06-confirmacion-tardia.puml)):** la `Pasarela de pago` envía una confirmación tardía por webhook y el sistema confirma o reembolsa y notifica vía `Servicio de mensajería`.
- **`ESC-04` ([cu07-cancelar-evento.puml](diagramas/secuencias/cu07-cancelar-evento.puml)):** el `Organizador` cancela un evento y el sistema solicita reembolsos a la `Pasarela de pago` original de cada compra y notifica a los compradores vía `Servicio de mensajería`.

---

## 5. Vistas relacionadas

- **[Vista lógica (01-logica.md)](vistas/01-logica.md):** modela las abstracciones de negocio que manipula el sistema (`Evento`, `Localidad`, `Comprador`, `Reserva`, `Pago`, `Boleta`, `Reembolso`).
- **[Vista de procesos (02-procesos.md)](vistas/02-procesos.md):** abre la caja negra `Sistema de Boletería Cultural` en sus contenedores ejecutables y muestra cuál contenedor habla con cada actor y sistema externo.
- **[Vista de desarrollo (03-desarrollo.md)](vistas/03-desarrollo.md):** detalla los puertos y adaptadores hexagonales dentro de `API de Boletería`.
- **[Vista física (04-fisica.md)](vistas/04-fisica.md):** muestra los nodos de despliegue, puertos de red y protocolos hacia cada sistema externo.
