import { AdaptadorNodemailer } from '../adaptadores/salida/mensajeria/adaptador-nodemailer';
import { AdaptadorResend } from '../adaptadores/salida/mensajeria/adaptador-resend';
import {
  AdaptadorPasarelaSimulada,
  normalizarEstadoInicialSimulada,
} from '../adaptadores/salida/pasarelas/adaptador-pasarela-simulada';
import { AdaptadorStripeSandbox } from '../adaptadores/salida/pasarelas/adaptador-stripe-sandbox';
import { ErrorServicioExterno } from '../hexagono/dominio/errores-dominio';
import { PasarelaPago, RegistroPasarelasPago } from '../hexagono/puertos/salida/pasarela-pago';
import { ServicioMensajeria } from '../hexagono/puertos/salida/servicio-mensajeria';

function leerTextoEnv(nombre: string, valorPorDefecto = ''): string {
  return process.env[nombre]?.trim() || valorPorDefecto;
}

function crearAdaptadorStripeDesdeEnv(): AdaptadorStripeSandbox {
  return new AdaptadorStripeSandbox({
    secretKey: leerTextoEnv('STRIPE_SECRET_KEY'),
    publishableKey: leerTextoEnv('STRIPE_PUBLISHABLE_KEY'),
    webhookSecret: leerTextoEnv('STRIPE_WEBHOOK_SECRET'),
    currency: leerTextoEnv('STRIPE_CURRENCY', 'cop'),
    apiBaseUrl: leerTextoEnv('STRIPE_API_URL', 'https://api.stripe.com/v1'),
    frontendUrl: leerTextoEnv('FRONTEND_URL', 'http://localhost:5173'),
  });
}

function crearAdaptadorSimuladaDesdeEnv(): AdaptadorPasarelaSimulada {
  return new AdaptadorPasarelaSimulada({
    defaultStatus: normalizarEstadoInicialSimulada(
      leerTextoEnv('SIMULATED_GATEWAY_DEFAULT_STATUS', 'PENDIENTE')
    ),
    webhookSecret: leerTextoEnv('SIMULATED_GATEWAY_WEBHOOK_SECRET', 'simulada_webhook_secret_dev'),
    frontendUrl: leerTextoEnv('FRONTEND_URL', 'http://localhost:5173'),
  });
}

function construirMapaPasarelas(): Map<string, PasarelaPago> {
  const pasarelas = new Map<string, PasarelaPago>();
  const stripe = crearAdaptadorStripeDesdeEnv();
  const simulada = crearAdaptadorSimuladaDesdeEnv();
  pasarelas.set(stripe.nombreProveedor, stripe);
  pasarelas.set(simulada.nombreProveedor, simulada);
  return pasarelas;
}

export function crearRegistroPasarelas(proveedorActivo: string): RegistroPasarelasPago {
  const nombreActivo = proveedorActivo.trim().toLowerCase();
  const pasarelas = construirMapaPasarelas();

  if (!pasarelas.has(nombreActivo)) {
    throw new Error(
      `PAYMENT_GATEWAY no soportado: "${proveedorActivo}". Disponibles: ${Array.from(pasarelas.keys()).join(', ')}.`
    );
  }

  return {
    obtenerActiva(): PasarelaPago {
      return pasarelas.get(nombreActivo)!;
    },
    obtenerPorProveedor(proveedor: string): PasarelaPago {
      const clave = proveedor.trim().toLowerCase();
      const encontrada = pasarelas.get(clave);
      if (!encontrada) {
        throw new ErrorServicioExterno(`No existe adaptador registrado para la pasarela "${proveedor}".`);
      }
      return encontrada;
    },
  };
}

function crearAdaptadorNodemailerDesdeEnv(): AdaptadorNodemailer {
  const puerto = Number(leerTextoEnv('SMTP_PORT', '587'));
  const puertoValido = Number.isFinite(puerto) && puerto > 0 ? puerto : 587;
  const secureEnv = leerTextoEnv('SMTP_SECURE');
  const secure = secureEnv ? secureEnv.toLowerCase() === 'true' : puertoValido === 465;

  return new AdaptadorNodemailer({
    host: leerTextoEnv('SMTP_HOST'),
    port: puertoValido,
    secure,
    user: leerTextoEnv('SMTP_USER'),
    pass: leerTextoEnv('SMTP_PASS'),
    from: leerTextoEnv('SMTP_FROM', leerTextoEnv('MAIL_FROM', 'no-reply@boleteria.ucaldas.edu.co')),
  });
}

export function crearServicioMensajeria(proveedorActivo: string): ServicioMensajeria {
  const clave = proveedorActivo.trim().toLowerCase();

  if (clave === 'resend') {
    return new AdaptadorResend({
      apiKey: leerTextoEnv('RESEND_API_KEY'),
      mailFrom: leerTextoEnv('MAIL_FROM', 'onboarding@resend.dev'),
    });
  }

  if (clave === 'nodemailer') {
    return crearAdaptadorNodemailerDesdeEnv();
  }

  throw new Error(
    `MESSAGING_PROVIDER no soportado: "${proveedorActivo}". Disponibles: resend, nodemailer.`
  );
}
