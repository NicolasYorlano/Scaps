/** El modelo elegido: el primero, en el alta, o el que reemplaza al guardado. */
type PickedModel = {
  file: File;
  /** URL local, para verlo antes de subirlo. */
  preview: string;
  /** Cuando ya subió: si después falla el guardado, no se vuelve a subir. */
  url: string | null;
};

/** El modelo mientras se edita el producto. */
export type ModelEdit = {
  /** null: sigue el guardado o, en el alta, falta elegirlo. */
  picked: PickedModel | null;
  /** Por qué no sirvió el último archivo elegido. */
  rejected: string | null;
};
