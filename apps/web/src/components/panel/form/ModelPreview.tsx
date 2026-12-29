import AlertIcon from '@/components/icons/AlertIcon';
import CubeIcon from '@/components/icons/CubeIcon';
import { buttonClassName } from '@/components/ui/button';
import Spinner from '@/components/ui/Spinner';
import LazyModelViewer from '@/components/viewer/LazyModelViewer';
import { rotateHintText, VIEWER_FAILURE_TEXT, VIEWER_STATUS } from '@/components/viewer/viewer-texts';
import { useModelView } from '@/hooks/viewer/useModelView';
import { useRotateHint } from '@/hooks/viewer/useRotateHint';
import { focusField } from '@/lib/forms';

type Props = {
  url: string;
  label: string;
  /** Recién elegido: se abre solo. El guardado, con un botón. */
  isNew: boolean;
  /** El título de la sección: recibe el foco al abrirlo. */
  titleId: string;
};

/** El modelo del producto en 3D, el guardado o el recién elegido. */
export default function ModelPreview({ url, label, isNew, titleId }: Props) {
  const { view, failure, progress, open, handlers } = useModelView(isNew);
  const hint = useRotateHint();
  // Uno nuevo que no se puede mostrar tiene su propio aviso, abajo de la caja.
  const broken = isNew && failure === 'model';

  function handleOpen() {
    open();
    // El botón desaparece: el foco pasa al título, y el Tab sigue por el modelo.
    focusField(titleId, { preventScroll: true });
  }

  return (
    <>
      <div className="relative flex aspect-4/3 items-center justify-center overflow-hidden rounded-scaps border border-scaps-border bg-scaps-sunken">
        {view === 'closed' && (
          <div className="flex flex-col items-center gap-3 px-4 text-center">
            <CubeIcon className="size-8 text-scaps-text-annotation" />
            {failure && !broken && (
              <p role="alert" className="text-sm text-balance text-scaps-text-secondary">
                {VIEWER_FAILURE_TEXT[failure]}
              </p>
            )}
            {failure === 'viewer' ? (
              // Un archivo del visor que no llega no vuelve solo: hace falta la página nueva.
              <button type="button" onClick={() => window.location.reload()} className={buttonClassName('secondary', 'sm')}>
                Recargar la página
              </button>
            ) : (
              failure !== 'webgl' && (
                <button type="button" onClick={handleOpen} className={buttonClassName('secondary', 'sm')}>
                  Ver en 3D
                </button>
              )
            )}
          </div>
        )}

        {view !== 'closed' && (
          <div
            inert={view === 'loading'}
            {...hint.handlers}
            className={`absolute inset-0 cursor-grab bg-scaps-photo transition-opacity duration-300 active:cursor-grabbing motion-reduce:transition-none ${view === 'loading' ? 'opacity-0' : ''}`}
          >
            {/* mix-blend-multiply: el 3D toma el fondo de la caja, como en la tienda. */}
            <LazyModelViewer
              url={url}
              label={label}
              className="mix-blend-multiply focus-visible:-outline-offset-2 focus-visible:outline-scaps-page"
              {...handlers}
            />
          </div>
        )}
        {view === 'loading' && (
          <p aria-hidden="true" className="flex items-center gap-2 text-sm text-scaps-text-secondary">
            <Spinner />
            Cargando 3D…
            {progress !== null && <span className="tabular-nums">{progress} %</span>}
          </p>
        )}
        {view === '3d' && (
          <p
            aria-hidden="true"
            className={`pointer-events-none absolute bottom-2 left-2 rounded-full bg-scaps-canvas px-3 py-1 text-xs text-scaps-text-secondary transition-opacity duration-300 ${hint.rotated && !hint.viewerFocused ? 'opacity-0' : ''}`}
          >
            {rotateHintText(hint.viewerFocused)}
          </p>
        )}
        <p role="status" className="sr-only">
          {VIEWER_STATUS[view]}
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
