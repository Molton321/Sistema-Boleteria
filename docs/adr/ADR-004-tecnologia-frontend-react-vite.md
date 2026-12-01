# ADR-004: Usar React con Vite y TypeScript para la interfaz web

## Estado
**Propuesto** — 2026-12-01  
*(Estado provisional en Etapa 1 para permitir ajustes tras la revisión de la propuesta del equipo antes de iniciar la Etapa 2.)*

## Contexto
El producto debe entregar **dos partes funcionales desde una interfaz web con pantallas** —administración para el organizador y compra/consulta para el comprador— conectadas al mismo núcleo, sin que el diseño visual sea criterio de evaluación ([RT-05](../drivers.md#3-restricciones), [RN-04](../drivers.md#3-restricciones)). El frontend debe mantenerse estrictamente como un **cliente externo** que consume el adaptador HTTP del backend ([RT-01](../drivers.md#3-restricciones)), ser ágil de desarrollar por 3 personas en 2 semanas ([RN-01](../drivers.md#3-restricciones)) y soportar una barra de control del reloj visible únicamente cuando `CLOCK_MODE=controllable` ([RT-04](../drivers.md#3-restricciones), [PA-04](../drivers.md#4-preocupaciones-arquitectónicas)).

## Alternativas consideradas

### Opción A: React + Vite + TypeScript (SPA desacoplada)
- **Ventajas:**
  - Mismo lenguaje TypeScript que el backend (`ADR-003`), permitiendo reutilizar el lenguaje ubicuo y los contratos DTO sin cambio de stack (`RN-01`).
  - Separación física estricta en `src/frontend/`: es un cliente HTTP puro sin posibilidad de importar código del núcleo ni de la base de datos (`RT-01`).
  - Arranque instantáneo con Vite y mínima ceremonia para construir pantallas funcionales de organizador, comprador, visualización de QR y barra de reloj controlable (`RT-04`, `RT-05`).
- **Desventajas:**
  - Requiere gestionar estado de cliente y enrutamiento SPA (`react-router-dom`) y mantener sincronizados los contratos JSON con el adaptador HTTP.
  - Exige configurar CORS en el adaptador HTTP durante desarrollo local.

### Opción B: Angular + TypeScript
- **Ventajas:**
  - Framework opinado con tipado estricto y mencionado en ejemplos teóricos del curso.
- **Desventajas:**
  - Mayor boilerplate (módulos/componentes/servicios/RxJS) que consume horas valiosas en un equipo de 3 personas con 27 h/iteración (`RN-01`, `RN-04`) sin aportar beneficios proporcionales para pantallas MVP.

### Opción C: Next.js (Full-stack React con Server Actions / SSR)
- **Ventajas:**
  - Enrutamiento integrado y renderizado en servidor.
- **Desventajas:**
  - Riesgo arquitectónico alto de mezclar la capa web con el backend y diluir la frontera clara entre cliente externo y adaptador HTTP del hexágono (`RT-01`).

## Decisión
Se propone elegir la **Opción A: React + Vite + TypeScript** como aplicación SPA independiente dentro de `src/frontend/`, comunicándose exclusivamente por HTTP/JSON con el adaptador HTTP del backend.

Responde directamente a [RT-01](../drivers.md#3-restricciones) (separación limpia de fronteras), [RT-05](../drivers.md#3-restricciones) (pantallas web funcionales para organizador y comprador), [RN-01](../drivers.md#3-restricciones) y [RN-04](../drivers.md#3-restricciones) (velocidad MVP con un solo lenguaje).

## Consecuencias

### Positivas
- Desacoplamiento total entre interfaz web y lógica de negocio; las reglas viven exclusivamente en `src/backend/hexagono/`.
- Construcción ágil de las pantallas de cartelera, reserva, pago, boletas QR, gestión de eventos y control del reloj.

### Negativas y costos aceptados
- **Dos procesos en desarrollo local:** durante el desarrollo se ejecutan por separado el servidor backend y el servidor Vite (coordinado con instrucciones claras en `README.md`).
- **Duplicación ligera de tipos de respuesta:** los contratos DTO consumidos por la UI deben mantenerse alineados con el adaptador HTTP.

### Riesgos y mitigación
- **Riesgo:** Replicar validaciones de negocio (cálculo de tarifas SIA o validación de cupos) únicamente en el frontend.
- **Mitigación:** Tratar al frontend solo como presentación; todas las reglas de negocio se validan obligatoriamente en el dominio backend y se verifican en `validacion.md`.

### Vistas afectadas
- Vista de procesos (`02-procesos.md` — Iteración 1) y Vista física (`04-fisica.md` — Iteración 1)
