# ADR-001: Adoptar Arquitectura Hexagonal (Puertos y Adaptadores) para aislar el núcleo del negocio

## Estado
**Propuesto** — 2026-12-01  
*(Según el cronograma de la guía del proyecto final, este ADR se documenta en estado `Propuesto` en Etapa 1 / Semana 0 y se formalizará como `Aceptado` al iniciar la Etapa 2 / Iteración 1.)*

## Contexto
El sistema de boletería cultural debe permitir **cambiar o integrar la pasarela de pago y el servicio de mensajería solo por configuración (`.env`) y agregando adaptadores, sin modificar ningún archivo del dominio ni de los casos de uso en el historial de Git** ([RT-02](../drivers.md#3-restricciones), [EAC-01](../drivers.md#eac-01-mantenibilidad-modularidad-y-modificabilidad)). Adicionalmente, el sistema debe aislar el tiempo detrás de un puerto (`RelojSistema` y `RelojControlable`, [RT-04](../drivers.md#3-restricciones)), consultar un SIA simulado, persistir en una base de datos relacional ([RT-03](../drivers.md#3-restricciones)) y atender múltiples puntos de entrada: API REST para la interfaz web de organizador y comprador, webhooks de pasarelas de pago y un script CLI de datos de demostración ([RT-05](../drivers.md#3-restricciones)). La guía exige elegir y justificar con criterio entre **Arquitectura Hexagonal** y **Clean Architecture** ([RT-01](../drivers.md#3-restricciones), [PA-01](../drivers.md#4-preocupaciones-arquitectónicas)).

## Alternativas consideradas

### Opción A: Arquitectura Hexagonal (Puertos y Adaptadores)
- **Descripción:** Divide el sistema en una frontera clara **dentro (`hexagono/`) vs. fuera (`adaptadores/`)**. El hexágono agrupa `dominio/` (entidades y políticas), `puertos/entrada/` (interfaces de casos de uso y DTOs simples), `puertos/salida/` (contratos hacia BD, pasarelas, mensajería, SIA, reloj, QR y autenticación) y `aplicacion/` (servicios que implementan los puertos de entrada). Los adaptadores se separan explícitamente por lado: `adaptadores/entrada/` (conductores: HTTP REST, webhooks, script CLI) y `adaptadores/salida/` (conducidos: PostgreSQL, ePayco, 2da pasarela, Resend, 2da mensajería, SIA, Relojes, QR, JWT). `main.ts` actúa como única raíz de composición.
- **Ventajas:**
  - Hace **explícitos tanto los puertos de entrada como los de salida**, evitando que la API HTTP o el script CLI dependan de clases concretas de casos de uso.
  - Separa físicamente quién inicia la conversación (`adaptadores/entrada/`) de a quién llama el núcleo (`adaptadores/salida/`), eliminando ambigüedades al agregar la segunda pasarela y mensajería en Iteración 2 (`RT-02`, `EAC-01`).
  - Se alinea de forma natural con el problema central del proyecto: múltiples actores externos intercambiables (dos pasarelas, dos mensajerías, dos relojes, SIA, BD, web y CLI) conectados a un mismo núcleo.
  - Verificación directa de la regla de dependencia en una sola frontera (`hexagono/` nunca importa `adaptadores/` ni frameworks).
- **Desventajas:**
  - Requiere definir interfaces de entrada y DTOs simples adicionales frente a llamar directamente los casos de uso.
  - No prescribe por sí misma subcapas internas complejas dentro del hexágono (se resuelve manteniendo `dominio/` y `aplicacion/` separados dentro de `hexagono/`).

### Opción B: Clean Architecture (cuatro círculos concéntricos)
- **Descripción:** Organiza el código en círculos concéntricos (`dominio/`, `aplicacion/` con casos de uso y puertos de salida, `infraestructura/` con controladores y adaptadores, y capa de frameworks/composición).
- **Ventajas:**
  - Muy prescriptiva respecto a la separación entre reglas de negocio universales (entidades) y reglas específicas de aplicación (casos de uso).
  - Menos interfaces de entrada si los controladores invocan directamente las clases de casos de uso.
- **Desventajas:**
  - Deja implícitos los puertos de entrada (*input boundaries*) y mezcla en una sola carpeta `infraestructura/` tanto adaptadores de entrada (controladores REST/webhooks) como adaptadores de salida (PostgreSQL, ePayco, Resend, SIA, Reloj).
  - Genera dudas frecuentes en equipos pequeños sobre dónde ubicar frameworks web frente a adaptadores de interfaz.

## Decisión
Se propone elegir la **Opción A: Arquitectura Hexagonal (Puertos y Adaptadores)**, manteniendo dentro de `hexagono/` la distinción limpia entre `dominio/`, `puertos/{entrada,salida}/` y `aplicacion/`.

Esta decisión responde directamente a [RT-01](../drivers.md#3-restricciones), [RT-02](../drivers.md#3-restricciones), [RT-04](../drivers.md#3-restricciones), [RT-05](../drivers.md#3-restricciones) y [EAC-01](../drivers.md#eac-01-mantenibilidad-modularidad-y-modificabilidad): dado que el mayor riesgo arquitectónico del proyecto es la multiplicidad e intercambiabilidad de integraciones externas (pasarelas, mensajería, SIA, reloj controlable y BD) junto con múltiples conductores (web, webhooks y CLI), hacer explícitos ambos lados de la frontera garantiza la menor fricción y mayor claridad verificable en el código y en la sustentación.

## Consecuencias

### Positivas
- El cambio de pasarela (`IT-04`) y de mensajería (`IT-05`) en Iteración 2 se reduce a crear clases nuevas en `adaptadores/salida/` y registrarlas en `configuracion/`, con **0 modificaciones en `hexagono/`**.
- El mismo núcleo atiende sin duplicar reglas tanto a la API REST (organizador y comprador) como al script de datos demo y a los webhooks de pasarelas.
- La regla de dependencia es auditable automáticamente con `dependency-cruiser` y `grep`.

### Negativas y costos aceptados
- **Mayor cantidad de archivos y clases de traducción (DTOs y mapeadores):** cada caso de uso agrega su puerto de entrada y sus DTOs simples, aumentando el volumen inicial de archivos en un equipo de 3 personas (`RN-01`).
- **Indirección adicional en tiempo de ejecución:** cada petición atraviesa adaptador HTTP → puerto de entrada → servicio de aplicación → puerto de salida → adaptador de BD/externo (costo de microsegundos, aceptable frente a `EAC-04` < 2 s).

### Riesgos y mitigación
- **Riesgo:** Fuga de tipos de Express, PostgreSQL o ePayco hacia `hexagono/puertos/` o validación de reglas de negocio dentro de los controladores HTTP.
- **Mitigación:** Verificación obligatoria con `dependency-cruiser` y revisión de PR según [checklist-pr.md](../equipo/checklist-pr.md) por el Gerente de Calidad (Juan Manuel).

### Vistas afectadas
- [Vista de desarrollo (03-desarrollo.md)](../vistas/03-desarrollo.md)
- Vista de procesos (`02-procesos.md` — a completar en Iteración 1)
