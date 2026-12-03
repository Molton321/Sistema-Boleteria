import path from 'node:path';
import dotenv from 'dotenv';

dotenv.config({ path: path.resolve(__dirname, '../../../.env') });
dotenv.config();

export type ModoReloj = 'system' | 'controllable';

export interface ConfiguracionAplicacion {
  readonly port: number;
  readonly corsOrigin: string;
  readonly databaseUrl: string;
  readonly jwtSecret: string;
  readonly jwtExpiresIn: string;
  readonly clockMode: ModoReloj;
  readonly paymentGateway: string;
  readonly messagingProvider: string;
}

function leerObligatoria(nombre: string, valorPorDefecto?: string): string {
  const valor = process.env[nombre]?.trim() || valorPorDefecto;
  if (!valor) {
    throw new Error(`Variable de entorno obligatoria no definida: ${nombre}`);
  }
  return valor;
}

function leerModoReloj(): ModoReloj {
  const modo = (process.env.CLOCK_MODE ?? 'system').trim().toLowerCase();
  if (modo !== 'system' && modo !== 'controllable') {
    throw new Error(`CLOCK_MODE inválido: "${modo}". Use "system" o "controllable".`);
  }
  return modo;
}

export function cargarConfiguracion(): ConfiguracionAplicacion {
  return {
    port: Number(process.env.PORT ?? 3000),
    corsOrigin: process.env.CORS_ORIGIN?.trim() || 'http://localhost:5173',
    databaseUrl: leerObligatoria(
      'DATABASE_URL',
      'postgresql://boleteria:boleteria_dev@localhost:5432/boleteria_cultural'
    ),
    jwtSecret: leerObligatoria('JWT_SECRET', 'dev_jwt_secret_cambiar_en_env'),
    jwtExpiresIn: process.env.JWT_EXPIRES_IN?.trim() || '8h',
    clockMode: leerModoReloj(),
    paymentGateway: (process.env.PAYMENT_GATEWAY ?? 'epayco').trim().toLowerCase(),
    messagingProvider: (process.env.MESSAGING_PROVIDER ?? 'resend').trim().toLowerCase(),
  };
}
