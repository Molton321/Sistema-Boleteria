import { AdaptadorResend } from '../adaptadores/salida/mensajeria/adaptador-resend';
import { AdaptadorEpaycoSandbox } from '../adaptadores/salida/pasarelas/adaptador-epayco-sandbox';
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

function construirMapaPasarelas(): Map<string, PasarelaPago> {
  const pasarelas = new Map<string, PasarelaPago>();
  const epayco = crearAdaptadorEpaycoDesdeEnv();
  pasarelas.set(epayco.nombreProveedor, epayco);
  // IT-04 (Iteración 2): registrar aquí la segunda pasarela Sandbox sin tocar hexagono/.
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

export function crearServicioMensajeria(proveedorActivo: string): ServicioMensajeria {
  const clave = proveedorActivo.trim().toLowerCase();

  if (clave === 'resend') {
    return new AdaptadorResend({
      apiKey: leerTextoEnv('RESEND_API_KEY'),
      mailFrom: leerTextoEnv('MAIL_FROM', 'onboarding@resend.dev'),
    });
  }

  // IT-05 (Iteración 2): agregar aquí el segundo adaptador de mensajería sin tocar hexagono/.
  throw new Error(`MESSAGING_PROVIDER no soportado: "${proveedorActivo}". Disponibles: resend.`);
}
