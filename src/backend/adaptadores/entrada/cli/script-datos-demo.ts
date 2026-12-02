import crypto from 'node:crypto';
import { cargarConfiguracion } from '../../../configuracion/env';
import { crearPoolPostgreSQL } from '../../salida/persistencia/pool-pg';

function generarHashContrasena(contrasena: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const hash = crypto.scryptSync(contrasena, salt, 64).toString('hex');
  return `scrypt:${salt}:${hash}`;
}

const IDS_DEMO = {
  organizador: '11111111-1111-4111-8111-111111111111',
  eventoConcierto: '22222222-2222-4222-8222-222222222201',
  eventoTeatro: '22222222-2222-4222-8222-222222222202',
  eventoBorrador: '22222222-2222-4222-8222-222222222203',
  locConciertoGeneral: '33333333-3333-4333-8333-333333333301',
  locConciertoPreferencial: '33333333-3333-4333-8333-333333333302',
  locTeatroGeneral: '33333333-3333-4333-8333-333333333303',
  locBorradorAuditorio: '33333333-3333-4333-8333-333333333304',
} as const;

async function cargarDatosDemo(): Promise<void> {
  const config = cargarConfiguracion();
  const pool = crearPoolPostgreSQL(config.databaseUrl);
  const cliente = await pool.connect();

  try {
    await cliente.query('BEGIN');

    // 1. Organizador de prueba (credenciales documentadas en README.md)
    const hashContrasena = generarHashContrasena('Cultura2026!');
    await cliente.query(
      `INSERT INTO organizadores (id, nombre, correo, contrasena_hash)
       VALUES ($1, $2, $3, $4)
       ON CONFLICT (correo) DO UPDATE
       SET nombre = EXCLUDED.nombre`,
      [
        IDS_DEMO.organizador,
        'Oficina de Cultura Universitaria',
        'organizador@ucaldas.edu.co',
        hashContrasena,
      ]
    );

    // 2. Eventos de demostración (2 publicados y 1 en borrador)
    const eventos = [
      {
        id: IDS_DEMO.eventoConcierto,
        nombre: 'Concierto Orquesta Sinfónica Universitaria',
        fechaHoraInicio: '2026-12-18T19:00:00-05:00',
        lugar: 'Teatro 8 de Junio',
        estado: 'PUBLICADO',
      },
      {
        id: IDS_DEMO.eventoTeatro,
        nombre: 'Obra de Teatro: Voces del Campus',
        fechaHoraInicio: '2026-12-20T18:30:00-05:00',
        lugar: 'Auditorio Tulio Gómez Estrada',
        estado: 'PUBLICADO',
      },
      {
        id: IDS_DEMO.eventoBorrador,
        nombre: 'Conferencia de Arquitectura y Arte Digital',
        fechaHoraInicio: '2026-12-22T15:00:00-05:00',
        lugar: 'Sala Carlos Náder',
        estado: 'BORRADOR',
      },
    ];

    for (const evento of eventos) {
      await cliente.query(
        `INSERT INTO eventos (id, organizador_id, nombre, fecha_hora_inicio, lugar, estado)
         VALUES ($1, $2, $3, $4, $5, $6)
         ON CONFLICT (id) DO NOTHING`,
        [
          evento.id,
          IDS_DEMO.organizador,
          evento.nombre,
          evento.fechaHoraInicio,
          evento.lugar,
          evento.estado,
        ]
      );
    }

    // 3. Localidades en pesos colombianos (COP)
    const localidades = [
      {
        id: IDS_DEMO.locConciertoGeneral,
        eventoId: IDS_DEMO.eventoConcierto,
        nombre: 'General',
        aforo: 50,
        precioCop: 20000,
      },
      {
        id: IDS_DEMO.locConciertoPreferencial,
        eventoId: IDS_DEMO.eventoConcierto,
        nombre: 'Preferencial',
        aforo: 10,
        precioCop: 40000,
      },
      {
        id: IDS_DEMO.locTeatroGeneral,
        eventoId: IDS_DEMO.eventoTeatro,
        nombre: 'Platea Única',
        aforo: 4,
        precioCop: 15000,
      },
      {
        id: IDS_DEMO.locBorradorAuditorio,
        eventoId: IDS_DEMO.eventoBorrador,
        nombre: 'Auditorio General',
        aforo: 30,
        precioCop: 10000,
      },
    ];

    for (const loc of localidades) {
      await cliente.query(
        `INSERT INTO localidades (id, evento_id, nombre, aforo, precio_cop)
         VALUES ($1, $2, $3, $4, $5)
         ON CONFLICT (id) DO NOTHING`,
        [loc.id, loc.eventoId, loc.nombre, loc.aforo, loc.precioCop]
      );
    }

    // 4. Catálogo SIA simulado (estudiantes, egresados y ambos)
    const personasSia = [
      {
        documento: '1001001001',
        nombreCompleto: 'Laura Gómez (Estudiante)',
        esEstudiante: true,
        esEgresado: false,
      },
      {
        documento: '1002002002',
        nombreCompleto: 'Carlos Pérez (Egresado)',
        esEstudiante: false,
        esEgresado: true,
      },
      {
        documento: '1003003003',
        nombreCompleto: 'Sofía Ramírez (Estudiante y Egresada)',
        esEstudiante: true,
        esEgresado: true,
      },
    ];

    for (const persona of personasSia) {
      await cliente.query(
        `INSERT INTO sia_personas (documento, nombre_completo, es_estudiante, es_egresado)
         VALUES ($1, $2, $3, $4)
         ON CONFLICT (documento) DO UPDATE
         SET nombre_completo = EXCLUDED.nombre_completo,
             es_estudiante = EXCLUDED.es_estudiante,
             es_egresado = EXCLUDED.es_egresado`,
        [
          persona.documento,
          persona.nombreCompleto,
          persona.esEstudiante,
          persona.esEgresado,
        ]
      );
    }

    await cliente.query('COMMIT');

    const correoPrueba = process.env.DEMO_BUYER_EMAIL?.trim() || 'comprador.demo@ucaldas.edu.co';
    console.log('[demo] Datos de demostración cargados correctamente (idempotente):');
    console.log('  - Organizador: organizador@ucaldas.edu.co / Cultura2026!');
    console.log('  - Eventos: 2 publicados (Concierto, Teatro [aforo 4 para concurrencia]) + 1 borrador');
    console.log('  - SIA simulado:');
    console.log('      * 1001001001 -> ESTUDIANTE (50 % en 1 boleta/evento)');
    console.log('      * 1002002002 -> EGRESADO (30 % en 1 boleta/evento)');
    console.log('      * 1003003003 -> ESTUDIANTE + EGRESADO (aplica 50 %)');
    console.log('      * 1004004004 -> PUBLICO_GENERAL (0 %)');
    console.log(`  - Correo sugerido para pruebas de mensajería (Resend): ${correoPrueba}`);
  } catch (error) {
    await cliente.query('ROLLBACK');
    throw error;
  } finally {
    cliente.release();
    await pool.end();
  }
}

cargarDatosDemo().catch((error) => {
  console.error('[demo] Error cargando datos de demostración:', error);
  process.exit(1);
});
