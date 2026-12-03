export type TipoPublico = 'ESTUDIANTE' | 'EGRESADO' | 'PUBLICO_GENERAL';

export interface ConsultaSIA {
  consultarPorDocumento(documento: string): Promise<TipoPublico>;
}
