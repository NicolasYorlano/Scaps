import { useEffect } from 'react';
import { buttonClassName } from '@/components/ui/button';
import CubeIcon from '@/components/icons/CubeIcon';
import DropOverlay from './DropOverlay';
import FileButton from './FileButton';
import ModelPreview from './ModelPreview';
import PanelSection from '@/components/panel/PanelSection';
import UploadLine from './UploadLine';
import { useFileDrop } from '@/hooks/panel/useFileDrop';
import { focusField } from '@/lib/forms';
import type { ModelEdit } from '@/lib/panel/product-model';
import { MODEL_ACCEPT, isGlb, modelFileError, type CurrentUpload } from '@/lib/panel/uploads';

const TITLE_ID = 'model-title';
export const PICK_MODEL_ID = 'product-modelo';
const MESSAGE_ID = 'product-modelo-message';

/** El recuadro antes de elegir el modelo, en el alta. */
function EmptyPreview() {
  return (
    <div className="flex aspect-4/3 flex-col items-center justify-center gap-3 rounded-scaps border border-scaps-border bg-scaps-sunken px-4 text-center">
      <CubeIcon className="size-8 text-scaps-text-annotation" />
      <p className="text-sm text-balance text-scaps-text-muted">Cuando lo elijas, lo vas a ver acá en 3D.</p>
    </div>
  );
}

type Props = {
  /** El guardado. null: en el alta, todavía no hay. */
  url: string | null;
  productName: string;
  value: ModelEdit;
  onChange: (model: ModelEdit) => void;
  /** La pantalla ya intentó guardar: desde ahí se marca si falta. */
  submitAttempted?: boolean;
  /** El archivo que se está subiendo, o el que no se pudo subir. */
  upload: CurrentUpload | null;
};

/** El modelo 3D de un producto: verlo, y elegirlo o cambiarlo por otro que se ve apenas se elige. No llama a la API. */
export default function ModelField({url, productName, value: { picked, rejected }, onChange, submitAttempted = false, upload}: Props) {
  const preview = picked?.preview ?? null;
  const shown = preview ?? url;
  const error = rejected ?? (submitAttempted && shown === null ? 'Elegí el modelo 3D' : null);

  // Al cambiarlo o al salir, se libera la URL local del anterior.
  useEffect(() => {
    if (preview === null) return;
    return () => URL.revokeObjectURL(preview);
  }, [preview]);

  async function pick([file]: File[]) {
    let reason = modelFileError(file);
    if (reason === null && !(await isGlb(file))) reason = `${file.name} no se puede abrir: está dañado o no es un modelo .glb`;
    // Si no sirve, queda el que estaba.
    onChange(reason === null ? { picked: { file, preview: URL.createObjectURL(file), url: null }, rejected: null } : { picked, rejected: reason });
  }

  const drop = useFileDrop((files) => void pick(files));

  return (
    <PanelSection id={TITLE_ID} title="Modelo 3D">
      <div {...drop.handlers} className="relative flex flex-col gap-4">
        {shown === null ? (
          <EmptyPreview />
        ) : (
          <ModelPreview
            // Otro archivo arranca de cero.
            key={shown}
            url={shown}
            label={productName === '' ? 'Modelo 3D' : `Modelo 3D de ${productName}`}
            isNew={preview !== null}
            titleId={TITLE_ID}
          />
        )}

        <div id={MESSAGE_ID} className="flex flex-col gap-2 text-sm wrap-break-word">
          {picked && <UploadLine file={picked.file} url={picked.url} upload={upload} label={url === null ? undefined : 'Nuevo'} />}
          {error && (
            <p role="alert" className="font-medium text-scaps-error">
              {error}
            </p>
          )}
          <p className="text-scaps-text-muted">
            Un archivo .glb de hasta 20 MB.<span className="pointer-coarse:hidden"> También podés arrastrarlo acá.</span>
          </p>
        </div>

        <div className="flex flex-wrap gap-3">
          <FileButton id={PICK_MODEL_ID} accept={MODEL_ACCEPT} onFiles={(files) => void pick(files)} describedBy={MESSAGE_ID} className={picked && url ? 'grow' : ''}>
            {shown === null ? 'Elegir modelo' : 'Cambiar modelo'}
          </FileButton>
          {picked && url && (
            <button
              type="button"
              onClick={() => {
                onChange({ picked: null, rejected: null });
                // El botón desaparece: el foco pasa al de al lado.
                focusField(PICK_MODEL_ID);
              }}
              className={`${buttonClassName('secondary', 'xs')} grow`}
            >
              Volver al anterior
            </button>
          )}
        </div>

        {drop.over && <DropOverlay>Soltá el modelo acá</DropOverlay>}
      </div>
    </PanelSection>
  );
}
