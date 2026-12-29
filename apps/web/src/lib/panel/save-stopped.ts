/** El guardado del alta o de la edición se frenó: el texto va en la barra. */
export class SaveStopped extends Error {
  /** El campo que hay que mirar; null si no es ninguno. */
  readonly focusId: string | null;
  /** El archivo que no se pudo subir. */
  readonly file: File | null;

  constructor(message: string, { focusId = null, file = null }: { focusId?: string | null; file?: File | null } = {}) {
    super(message);
    this.focusId = focusId;
    this.file = file;
  }
}
