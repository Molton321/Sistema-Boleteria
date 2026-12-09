export interface GeneradorQR {
  generarCodigoUnico(): string;
  generarImagenQR(codigoUnico: string): Promise<string>;
}
