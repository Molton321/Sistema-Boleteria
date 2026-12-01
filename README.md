# Sistema de Boletería — Eventos Culturales de la Universidad

Proyecto final del curso **Arquitectura de Soluciones de Software** (Universidad de Caldas).  
Aplicación web MVP para la gestión y venta en línea de boletas de eventos culturales universitarios (conciertos, obras de teatro y conferencias), diseñada para permitir el **intercambio de pasarela de pago y servicio de mensajería solo por configuración (`.env`) sin modificar el núcleo del negocio**, con persistencia relacional y manejo del tiempo mediante puerto `Reloj`.

> **Estado actual:** Etapa 1 — Bases del proyecto (Semana 0). La documentación de arquitectura, gobierno de equipo TSPi, reglas SDD y especificaciones de la Iteración 1 están listas; `src/` permanece sin código hasta cerrar la alineación de la Etapa 1 e iniciar la Etapa 2 (Desarrollo incremental).

---

## Equipo de desarrollo (Roles TSPi)

| Integrante | Usuario GitHub | Rol TSPi primario | Rol TSPi secundario |
| :--- | :--- | :--- | :--- |
| **Alejandro** | `@AlejoPress4` | Líder de equipo | Gerente de desarrollo *(compartido)* |
| **Juan Manuel** | `@Aguirre1124` | Gerente de planeación | Gerente de calidad y proceso |
| **Milton** | `@Molton321` | Gerente de soporte | Gerente de desarrollo *(compartido)* |

Detalle de responsabilidades y acuerdos en [docs/equipo/roles.md](docs/equipo/roles.md) y [docs/equipo/normas.md](docs/equipo/normas.md).

---

## Mapa del repositorio

```text
.
├── AGENTS.md                        # Reglas permanentes para el agente de IA (SDD)
├── prompts/                         # Instrucciones reutilizables por fase SDD (0 a 5)
├── docs/
│   ├── arquitectura.md              # Mapa central de la arquitectura (arc42, v0.1)
│   ├── vision.md                    # Visión, objetivos de negocio, alcance MVP y stakeholders
│   ├── drivers.md                   # Casos de uso, escenarios ISO/IEC 25010, restricciones y matriz
│   ├── USO_IA.md                    # Declaración de uso de IA y revisiones humanas
│   ├── adr/                         # Registros de Decisiones Arquitectónicas (ADR-001 a ADR-009)
│   ├── vistas/                      # Vistas 4+1 documentadas (01-logica, 03-desarrollo; resto en Iter. 1)
│   ├── diagramas/                   # Diagramas PlantUML (.puml) versionados como texto
│   ├── equipo/                      # Normas, roles TSPi, checklist PR y alineación inicial
│   └── ceremonias/                  # Actas de planeación, revisión y retrospectiva por iteración
├── specs/                           # Especificaciones SDD por caso de uso (spec, plan, tasks, validacion)
└── src/                             # Código fuente (vacío en Etapa 1; poblado en Etapa 2)
```

---

## Navegación rápida

- **Documento maestro de arquitectura:** [docs/arquitectura.md](docs/arquitectura.md)
- **Visión del producto (MVP):** [docs/vision.md](docs/vision.md)
- **Drivers y priorización:** [docs/drivers.md](docs/drivers.md)
- **Registro de decisiones iniciales (`/grill-me`):** [docs/equipo/alineacion-inicial.md](docs/equipo/alineacion-inicial.md)
- **Acta de planeación — Iteración 1:** [docs/ceremonias/iteracion-01/planeacion.md](docs/ceremonias/iteracion-01/planeacion.md)
- **Checklist de Pull Requests y tablero GitHub Projects:** [docs/equipo/checklist-pr.md](docs/equipo/checklist-pr.md)

---

## Instalación y ejecución (Etapa 2)

> Esta sección se completará en la Etapa 2 (`IT-01` e `IT-03`) con los comandos exactos para ejecutar el proyecto desde cero, incluyendo:
> 1. Arranque de la base de datos relacional (`docker compose up -d`).
> 2. Configuración de variables de entorno (`.env`) para elegir pasarela de pago (`ePayco` / segunda pasarela), mensajería (`Resend` / segunda mensajería) y modo de reloj (`system` / `controllable`).
> 3. Ejecución del script de datos de demostración (organizador, eventos con localidades, compradores y SIA simulado con estudiantes y egresados).
> 4. Arranque del backend y la interfaz web de organizador y comprador.
> 5. Verificación automática de la regla de dependencia (`npx depcruise`).
