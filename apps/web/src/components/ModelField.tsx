import { Suspense, lazy, useCallback, useEffect, useState } from 'react';
import AlertIcon from './AlertIcon';
import CubeIcon from './CubeIcon';
import ErrorBoundary from './ErrorBoundary';
import FileButton from './FileButton';
import PanelSection from './PanelSection';
import UploadLine from './UploadLine';
import { useFileDrop } from '../hooks/useFileDrop';
import { useRotateHint } from '../hooks/useRotateHint';
import { focusField } from '../lib/forms';
import { MODEL_ACCEPT, isGlb, modelFileError, type CurrentUpload } from '../lib/uploads';
import { supportsWebGL } from '../lib/webgl';

// Three.js y el visor pesan bastante: no se bajan hasta que hay algo para ver.
const ModelViewer = lazy(() => import('./ModelViewer'));

const TITLE_ID = 'model-title';
export const PICK_MODEL_ID = 'product-modelo';
const MESSAGE_ID = 'product-modelo-message';

const secondaryButtonClassName =
  'flex h-11 items-center justify-center rounded-scaps border border-scaps-border-input text-sm font-medium whitespace-nowrap text-scaps-text-secondary transition-colors enabled:hover:border-scaps-border-primary enabled:hover:bg-scaps-card-highlight enabled:hover:text-scaps-text-on-primary';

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

// Por qué no se ve: el modelo, el código del visor o el navegador.
type Failure = 'model' | 'viewer' | 'webgl';

type View = 'closed' | 'loading' | '3d' | Failure;

// Los mismos textos que en la ficha de la tienda.
const FAILURE_TEXT: Record<Failure, string> = {
  model: 'No pudimos cargar el modelo 3D. Probá de nuevo.',
  viewer: 'No pudimos cargar el visor 3D.',
  webgl: 'Tu navegador no puede mostrar el modelo 3D.',
};

// Sin WebGL no tiene sentido bajar nada.
const openView = (): View => (supportsWebGL() ? 'loading' : 'webgl');

type PreviewProps = {
  url: string;
  label: string;
  /** Recién elegido: se abre solo. El guardado, con un botón. */
  isNew: boolean;
};

function ModelPreview({ url, label, isNew }: PreviewProps) {
  const [view, setView] = useState<View>(() => (isNew ? openView() : 'closed'));
  // Avance de la descarga; null hasta que el servidor informa el tamaño.
  const [progress, setProgress] = useState<number | null>(null);
  const hint = useRotateHint();
  const open = view === 'loading' || view === '3d';
  // Uno nuevo que no se puede mostrar tiene su propio aviso, abajo de la caja.
  const broken = isNew && view === 'model';

  // Estable (useCallback): ModelViewer la vuelve a llamar si cambia.
  const handleReady = useCallback(() => setView('3d'), []);

  function handleOpen() {
    setProgress(null);
    setView(openView());
    // El botón desaparece: el foco pasa al título, y el Tab sigue por el modelo.
    focusField(TITLE_ID, { preventScroll: true });
  }

  return (
    <>
      <div className="relative flex aspect-4/3 items-center justify-center overflow-hidden rounded-scaps border border-scaps-border bg-scaps-sunken">
        {!open && (
          <div className="flex flex-col items-center gap-3 px-4 text-center">
            <CubeIcon className="size-8 text-scaps-text-annotation" />
            {view !== 'closed' && !broken && (
              <p role="alert" className="text-sm text-balance text-scaps-text-secondary">
                {FAILURE_TEXT[view]}
              </p>
            )}
            {view === 'viewer' ? (
              // Un archivo del visor que no llega no vuelve solo: hace falta la página nueva.
              <button type="button" onClick={() => window.location.reload()} className={`${secondaryButtonClassName} px-5`}>
                Recargar la página
              </button>
            ) : (
              view !== 'webgl' && (
                <button type="button" onClick={handleOpen} className={`${secondaryButtonClassName} px-5`}>
                  Ver en 3D
                </button>
              )
            )}
          </div>
        )}

        {open && (
          <div
            inert={view === 'loading'}
            {...hint.handlers}
            className={`absolute inset-0 cursor-grab bg-scaps-photo transition-opacity duration-300 active:cursor-grabbing motion-reduce:transition-none ${view === 'loading' ? 'opacity-0' : ''}`}
          >
            <ErrorBoundary onError={() => setView('viewer')}>
              <Suspense fallback={null}>
                {/* mix-blend-multiply: el 3D toma el fondo de la caja, como en la tienda. */}
                <ModelViewer
                  url={url}
                  label={label}
                  className="mix-blend-multiply focus-visible:-outline-offset-2 focus-visible:outline-scaps-page"
                  onProgress={setProgress}
                  onReady={handleReady}
                  onError={() => setView('model')}
                />
              </Suspense>
            </ErrorBoundary>
          </div>
        )}
        {view === 'loading' && (
          <p aria-hidden="true" className="flex items-center gap-2 text-sm text-scaps-text-secondary">
            <span className="size-3.5 animate-spin rounded-full border-2 border-current/30 border-t-current motion-reduce:animate-none" />
            Cargando 3D…
            {progress !== null && <span className="tabular-nums">{progress} %</span>}
          </p>
        )}
        {view === '3d' && (
          <p
            aria-hidden="true"
            className={`pointer-events-none absolute bottom-2 left-2 rounded-full bg-scaps-canvas px-3 py-1 text-xs text-scaps-text-secondary transition-opacity duration-300 ${hint.rotated && !hint.viewerFocused ? 'opacity-0' : ''}`}
          >
            {hint.viewerFocused ? 'Usá las flechas para rotar' : 'Arrastrá para rotar'}
          </p>
        )}
        <p role="status" className="sr-only">
          {view === 'loading' ? 'Cargando el modelo 3D…' : view === '3d' ? 'Modelo 3D listo' : ''}
        </p>
      </div>

      {broken && (
        <p role="alert" className="flex gap-2 text-sm text-scaps-warning">
          <AlertIcon className="mt-0.5 size-4 shrink-0" />
          <span className="min-w-0">No pudimos mostrar este modelo: puede estar dañado. Así tampoco se va a ver en la tienda.</span>
        </p>
      )}
    </>
  );
}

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
              className={`${secondaryButtonClassName} grow px-4`}
            >
              Volver al anterior
            </button>
          )}
        </div>

        {drop.over && (
          <div className="pointer-events-none absolute -inset-2 flex items-center justify-center rounded-scaps border-2 border-dashed border-scaps-edit bg-scaps-card/85 sm:-inset-3">
            <p className="rounded-full bg-scaps-card-highlight px-5 py-2.5 text-base font-medium text-scaps-text">Soltá el modelo acá</p>
          </div>
        )}
      </div>
    </PanelSection>
  );
}
