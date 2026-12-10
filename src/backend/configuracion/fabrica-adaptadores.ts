import { AdaptadorNodemailer } from '../adaptadores/salida/mensajeria/adaptador-nodemailer';
import { AdaptadorResend } from '../adaptadores/salida/mensajeria/adaptador-resend';
import { AdaptadorEpaycoSandbox } from '../adaptadores/salida/pasarelas/adaptador-epayco-sandbox';
import { AdaptadorStripeSandbox } from '../adaptadores/salida/pasarelas/adaptador-stripe-sandbox';
import { AdaptadorWompiSandbox } from '../adaptadores/salida/pasarelas/adaptador-wompi-sandbox';
import { ErrorServicioExterno } from '../hexagono/dominio/errores-dominio';
import { PasarelaPago, RegistroPasarelasPago } from '../hexagono/puertos/salida/pasarela-pago';
import { ServicioMensajeria } from '../hexagono/puertos/salida/servicio-mensajeria';

function leerTextoEnv(nombre: string, valorPorDefecto = ''): string {
  return process.env[nombre]?.trim() || valorPorDefecto;
}

function crearAdaptadorEpaycoDesdeEnv(): AdaptadorEpaycoSandbox {
  return new AdaptadorEpaycoSandbox({
    publicKey: leerTextoEnv('EPAYCO_PUBLIC_KEY'),
    privateKey: leerTextoEnv('EPAYCO_PRIVATE_KEY'),
    pCustIdCliente: leerTextoEnv('EPAYCO_P_CUST_ID_CLIENTE'),
    pKey: leerTextoEnv('EPAYCO_P_KEY'),
    testMode: leerTextoEnv('EPAYCO_TEST_MODE', 'true').toLowerCase() !== 'false',
    appPublicUrl: leerTextoEnv('APP_PUBLIC_URL', 'http://localhost:3000'),
    frontendUrl: leerTextoEnv('FRONTEND_URL', 'http://localhost:5173'),
  });
}

function crearAdaptadorWompiDesdeEnv(): AdaptadorWompiSandbox {
  return new AdaptadorWompiSandbox({
    publicKey: leerTextoEnv('WOMPI_PUBLIC_KEY'),
    privateKey: leerTextoEnv('WOMPI_PRIVATE_KEY'),
    integritySecret: leerTextoEnv('WOMPI_INTEGRITY_SECRET'),
    eventsSecret: leerTextoEnv('WOMPI_EVENTS_SECRET'),
    apiBaseUrl: leerTextoEnv('WOMPI_API_URL', 'https://sandbox.wompi.co/v1'),
    checkoutUrl: leerTextoEnv('WOMPI_CHECKOUT_URL', 'https://checkout.wompi.co/p/'),
    frontendUrl: leerTextoEnv('FRONTEND_URL', 'http://localhost:5173'),
  });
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

function construirMapaPasarelas(): Map<string, PasarelaPago> {
  const pasarelas = new Map<string, PasarelaPago>();
  const epayco = crearAdaptadorEpaycoDesdeEnv();
  const wompi = crearAdaptadorWompiDesdeEnv();
  const stripe = crearAdaptadorStripeDesdeEnv();
  pasarelas.set(epayco.nombreProveedor, epayco);
  pasarelas.set(wompi.nombreProveedor, wompi);
  pasarelas.set(stripe.nombreProveedor, stripe);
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
