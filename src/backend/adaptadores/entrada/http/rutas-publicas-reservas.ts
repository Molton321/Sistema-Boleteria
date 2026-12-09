import { Router } from 'express';
import { ErrorValidacionDominio } from '../../../hexagono/dominio/errores-dominio';
import { ReservarBoletas, SolicitudReserva } from '../../../hexagono/puertos/entrada/reservar-boletas';

function leerTexto(valor: unknown, campo: string): string {
  if (typeof valor !== 'string' || !valor.trim()) {
    throw new ErrorValidacionDominio(`El campo ${campo} es obligatorio.`);
  }
  return valor.trim();
}

function leerCantidad(valor: unknown): number {
  const numero = typeof valor === 'string' && valor.trim() !== '' ? Number(valor) : valor;
  if (typeof numero !== 'number' || !Number.isInteger(numero)) {
    throw new ErrorValidacionDominio('La cantidad de boletas debe ser un número entero.');
  }
  return numero;
}

function parsearSolicitudReserva(cuerpo: unknown): SolicitudReserva {
  if (!cuerpo || typeof cuerpo !== 'object') {
    throw new ErrorValidacionDominio('El cuerpo de la solicitud de reserva es inválido.');
  }
  const datos = cuerpo as Record<string, unknown>;
  return {
    eventoId: leerTexto(datos.eventoId, 'eventoId'),
    localidadId: leerTexto(datos.localidadId, 'localidadId'),
    cantidad: leerCantidad(datos.cantidad),
    documento: leerTexto(datos.documento, 'documento'),
    correo: leerTexto(datos.correo, 'correo'),
    celular: leerTexto(datos.celular, 'celular'),
  };
}

export function crearRutasPublicasReservas(reservarBoletas: ReservarBoletas): Router {
  const router = Router();

  router.post('/', async (req, res, next) => {
    try {
      const solicitud = parsearSolicitudReserva(req.body);
      const resultado = await reservarBoletas.ejecutar(solicitud);
      res.status(201).json(resultado);
    } catch (error) {
      next(error);
    }
  });

  return router;
}
