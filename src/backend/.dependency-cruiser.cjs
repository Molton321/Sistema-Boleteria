/** @type {import('dependency-cruiser').IConfiguration} */
module.exports = {
  forbidden: [
    {
      name: 'no-circular',
      severity: 'error',
      comment: 'No se permiten dependencias cíclicas en el monolito modular (ADR-002).',
      from: {},
      to: {
        circular: true,
      },
    },
    {
      name: 'hexagono-no-importa-adaptadores-ni-composicion',
      severity: 'error',
      comment: 'El núcleo (hexagono/) jamás puede depender de adaptadores/, configuracion/ ni main.ts (ADR-001, RT-01).',
      from: {
        path: '^hexagono/',
      },
      to: {
        path: '^(adaptadores/|configuracion/|main\\.ts$)',
      },
    },
    {
      name: 'hexagono-no-importa-paquetes-externos',
      severity: 'error',
      comment: 'El núcleo (hexagono/) no puede importar frameworks, drivers SQL ni SDKs externos (AGENTS.md, RT-01).',
      from: {
        path: '^hexagono/',
      },
      to: {
        path: 'node_modules',
      },
    },
    {
      name: 'dominio-puro-sin-puertos-ni-aplicacion',
      severity: 'error',
      comment: 'hexagono/dominio/ solo puede importar otros archivos de hexagono/dominio/ (AGENTS.md).',
      from: {
        path: '^hexagono/dominio/',
      },
      to: {
        pathNot: '^hexagono/dominio/',
      },
    },
    {
      name: 'puertos-no-importan-aplicacion',
      severity: 'error',
      comment: 'Los puertos no pueden depender de implementaciones de casos de uso en hexagono/aplicacion/.',
      from: {
        path: '^hexagono/puertos/',
      },
      to: {
        path: '^hexagono/aplicacion/',
      },
    },
    {
      name: 'modulos-aplicacion-sin-dependencias-cruzadas',
      severity: 'error',
      comment: 'Los módulos de hexagono/aplicacion/ (eventos, reservas, pagos-y-boletas, autenticacion) no deben importarse entre sí (ADR-002).',
      from: {
        path: '^hexagono/aplicacion/([^/]+)/',
      },
      to: {
        path: '^hexagono/aplicacion/(?!$1/)[^/]+/',
      },
    },
  ],
  options: {
    tsPreCompilationDeps: true,
    tsConfig: {
      fileName: 'tsconfig.json',
    },
    exclude: {
      path: 'node_modules|dist',
    },
    reporterOptions: {
      text: {
        highlightFocused: true,
      },
    },
  },
};
