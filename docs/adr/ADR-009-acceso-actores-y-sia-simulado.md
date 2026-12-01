# ADR-009: Acceso diferenciado de actores (Comprador sin contraseña, Organizador con JWT) e integración simulada con el SIA

## Estado
**Aceptado** — 2026-12-01

## Contexto
Las reglas de negocio ([RN-02](../drivers.md#3-restricciones)) establecen dos requisitos de identidad distintos:
1. El **Comprador** se identifica únicamente con su número de documento, correo y número de celular, **sin contraseña** (`RNeg-03`).
2. El **Organizador** administra eventos, localidades, publicaciones y cancelaciones (`CU-01`, `CU-02`, `CU-07`), operaciones sensibles que deben protegerse frente a usuarios no autorizados ([EAC-05](../drivers.md#eac-05-seguridad-autenticidad-e-integridad-de-acceso-y-boletas), [PA-02](../drivers.md#4-preocupaciones-arquitectónicas)).
3. Para aplicar descuentos institucionales (50 % estudiante, 30 % egresado, 50 % si es ambos), el sistema debe consultar el documento del comprador en el **SIA** (`CU-04`), el cual en el alcance del curso se provee como un **SIA simulado** poblado por el script de datos de demostración ([RT-05](../drivers.md#3-restricciones)).

## Alternativas consideradas

### Opción A: Comprador sin contraseña + Organizador autenticado con correo/contraseña y JWT + puerto `ConsultaSIA` con adaptador simulado
- **Descripción:**
  - **Comprador:** proporciona documento, correo y celular al reservar (`CU-04`) o documento/correo al consultar sus boletas (`CU-08`), sin cuentas ni contraseñas.
  - **Organizador:** inicia sesión en `CU-09` (`AutenticarOrganizador`) con correo y contraseña hasheada (`bcrypt`/`scrypt`); recibe un JWT firmado verificado por un middleware en `adaptadores/entrada/http/` para todas las rutas administrativas. Las credenciales del organizador de prueba se cargan con el script de datos demo.
  - **SIA:** el núcleo define el puerto `ConsultaSIA` (`consultarTipoPublico(documento: string)`), implementado por `AdaptadorSIASimulado` leyendo registros de estudiantes y egresados cargados por el script demo (en tabla/archivo configurado), dejando listo el punto de extensión para un SIA real por HTTP sin tocar el núcleo.
- **Ventajas:**
  - Cumple simultáneamente `RNeg-03` (comprador sin contraseña) y `EAC-05` (operaciones administrativas protegidas con 100 % de rechazos 401/403 sin token válido).
  - Desacopla las librerías de criptografía/JWT (`ServicioAutenticacion`) y el origen de datos del SIA (`ConsultaSIA`) fuera de `hexagono/` (`RT-01`).
  - Se alinea 100 % con el script de datos demo exigido por `RT-05`.
- **Desventajas:**
  - Requiere implementar un flujo mínimo de login (`CU-09`) y manejo de token en el frontend administrativo.
  - Al no tener contraseña el comprador, `CU-08` (consultar mis boletas) depende de verificar la combinación documento + correo para mitigar consultas triviales de terceros.

### Opción B: Sin autenticación para el Organizador (panel abierto con selector de organizador)
- **Ventajas:**
  - Ahorra ~2 horas de desarrollo.
- **Desventajas:**
  - Incumple `EAC-05` (cualquier comprador podría cancelar eventos o modificar borradores desde la URL administrativa) y desaprovecha al organizador cargado por el script demo.

### Opción C: Autenticación institucional OAuth2/SSO externa para ambos actores
- **Ventajas:**
  - Estándar corporativo universitario.
- **Desventajas:**
  - Viola `RNeg-03` (el comprador explícitamente no usa contraseña ni registro institucional, además atiende público general externo) y excede el alcance MVP (`RN-01`, `RN-04`).

## Decisión
Se elige la **Opción A**: Comprador sin contraseña (`documento`, `correo`, `celular`), Organizador protegido mediante login simple y **JWT** (`CU-09`, puerto `ServicioAutenticacion`), y consulta académica aislada tras el puerto **`ConsultaSIA`** implementado por **`AdaptadorSIASimulado`**.

Responde a [RN-02](../drivers.md#3-restricciones), [RT-01](../drivers.md#3-restricciones), [RT-05](../drivers.md#3-restricciones), [EAC-05](../drivers.md#eac-05-seguridad-autenticidad-e-integridad-de-acceso-y-boletas), [PA-02](../drivers.md#4-preocupaciones-arquitectónicas) y [S-01](../vision.md#supuestos).

## Consecuencias

### Positivas
- Protección real de endpoints administrativos sin agregar fricción al comprador.
- Si en el futuro la universidad expone una API REST del SIA, solo se agrega un `AdaptadorSIAHttp` sin modificar `hexagono/`.
- Demostración clara de tarifas de estudiante (50 %), egresado (30 %), ambos (50 %) y público general (0 %) usando los registros del script demo.

### Negativas y costos aceptados
- **Seguridad acotada en consulta del comprador (`CU-08`):** al no existir contraseña para compradores por regla de negocio, la consulta web se limita a exigir coincidencia de documento y correo, aceptando este riesgo como restricción del dominio (ver `DT-02` en `docs/arquitectura.md`).
- **Gestión de secreto JWT:** el sistema requiere `JWT_SECRET` configurado en `.env`.

### Riesgos y mitigación
- **Riesgo:** Filtrar la librería `jsonwebtoken` o `bcrypt` dentro de `hexagono/`.
- **Mitigación:** Definir el puerto `ServicioAutenticacion` en `hexagono/puertos/salida/` e implementar el hashing/firmado únicamente en `adaptadores/salida/seguridad/`, verificado por `dependency-cruiser`.

### Vistas afectadas
- [Vista lógica (01-logica.md)](../vistas/01-logica.md) (`Organizador`, `Comprador`, `TipoPublico`)
- [Vista de desarrollo (03-desarrollo.md)](../vistas/03-desarrollo.md)
- Vista de contexto (`contexto.md` — Iteración 1) y Vista de procesos (`02-procesos.md` — Iteración 1)
