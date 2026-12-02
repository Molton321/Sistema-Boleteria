export type CodigoErrorDominio =
  | 'VALIDACION'
  | 'NO_AUTORIZADO'
  | 'NO_ENCONTRADO'
  | 'CONFLICTO'
  | 'REGLA_NEGOCIO'
  | 'SERVICIO_EXTERNO';

export class ErrorDominio extends Error {
  public readonly codigo: CodigoErrorDominio;

  constructor(codigo: CodigoErrorDominio, mensaje: string) {
    super(mensaje);
    this.name = new.target.name;
    this.codigo = codigo;
  }
}

export class ErrorValidacionDominio extends ErrorDominio {
  constructor(mensaje: string) {
    super('VALIDACION', mensaje);
  }
}

export class ErrorNoAutorizado extends ErrorDominio {
  constructor(mensaje: string) {
    super('NO_AUTORIZADO', mensaje);
  }
}

export class ErrorCredencialesInvalidas extends ErrorDominio {
  constructor(mensaje = 'Credenciales inválidas.') {
    super('NO_AUTORIZADO', mensaje);
  }
}

export class ErrorNoEncontrado extends ErrorDominio {
  constructor(mensaje: string) {
    super('NO_ENCONTRADO', mensaje);
  }
}

export class ErrorConflictoDominio extends ErrorDominio {
  constructor(mensaje: string) {
    super('CONFLICTO', mensaje);
  }
}

export class ErrorReglaNegocio extends ErrorDominio {
  constructor(mensaje: string) {
    super('REGLA_NEGOCIO', mensaje);
  }
}

export class ErrorServicioExterno extends ErrorDominio {
  constructor(mensaje: string) {
    super('SERVICIO_EXTERNO', mensaje);
  }
}
