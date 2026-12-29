import { useEffect, useRef } from 'react';
import CubeIcon from '@/components/icons/CubeIcon';
import Spinner from '@/components/ui/Spinner';
import LazyModelViewer from '@/components/viewer/LazyModelViewer';
import { preloadViewer } from '@/components/viewer/load-viewer';
import { rotateHintText, VIEWER_FAILURE_TEXT, VIEWER_STATUS } from '@/components/viewer/viewer-texts';
import type { ModelView } from '@/hooks/viewer/useModelView';
import { useRotateHint } from '@/hooks/viewer/useRotateHint';
import type { ProductDetail } from '@/types/product';

const BUTTON_LABEL = { closed: 'Ver en 3D', loading: 'Cancelar', '3d': 'Ver fotos' };

// Arriba a la derecha: esa esquina está libre en todas las fotos y se ve sin scrollear en cualquier pantalla.
// Anillo de foco oscuro: el claro del resto de la app no se ve sobre la foto blanca.
const buttonClassName =
  'absolute top-3 right-3 z-10 flex h-11 items-center gap-2 rounded-scaps border border-scaps-border-primary bg-scaps-canvas px-4 text-sm font-medium text-scaps-text-on-primary transition-colors hover:bg-scaps-card-highlight focus-visible:outline-scaps-page';

// Avisos encima de la foto o del visor: no ocupan lugar, así nada salta cuando aparecen.
// rounded-xl: en un renglón se ve como una píldora, y aguanta dos en un celular angosto.
const noteClassName =
  'pointer-events-none absolute bottom-3 left-3 max-w-[calc(100%-1.5rem)] rounded-xl bg-scaps-canvas px-3 py-1 text-xs text-scaps-text-secondary';

type Props = {
  product: ProductDetail;
  model: ModelView;
};

/** El 3D de la ficha, encima de la foto: el botón que lo abre y lo cierra, el visor y sus avisos. */
export default function GalleryViewer({ product, model }: Props) {
  const { view, failure, progress, open, close, handlers } = model;
  // La ayuda se va con el primer arrastre.
  const hint = useRotateHint();
  const buttonRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (view === 'closed') return;
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key !== 'Escape') return;
      close();
      // El visor se desmonta: si tenía el foco, no se pierde.
      buttonRef.current?.focus();
    }
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [view, close]);

  return (
    <>
      {/* Antes que el visor: el Tab va del botón al modelo y de ahí a las miniaturas. */}
      {/* Al acercarse ya se va pidiendo el código del visor. Mientras carga, el mismo botón cancela. */}
      <button
        ref={buttonRef}
        type="button"
        onClick={view === 'closed' ? open : close}
        onPointerEnter={preloadViewer}
        onFocus={preloadViewer}
        className={buttonClassName}
      >
        {view === 'closed' && <CubeIcon className="h-4 w-4" />}
        {BUTTON_LABEL[view]}
      </button>

      {view !== 'closed' && (
        // El visor carga encima de la foto, invisible: la foto sigue a la vista hasta que el modelo está listo.
        // El dedo sobre el visor rota la gorra, como en la landing.
        <div
          inert={view === 'loading'}
          {...hint.handlers}
          className={`absolute inset-0 cursor-grab overflow-hidden rounded-scaps bg-scaps-photo transition-opacity duration-300 active:cursor-grabbing motion-reduce:transition-none ${view === 'loading' ? 'pointer-events-none opacity-0' : ''}`}
        >
          {/* Anillo de foco hacia adentro: el contenedor recorta lo que sobresale. */}
          {/* mix-blend-multiply: el 3D toma el fondo de la caja igual que la foto. */}
          <LazyModelViewer
            url={product.glb_url}
            label={`Modelo 3D de ${product.nombre}`}
            className="rounded-scaps mix-blend-multiply focus-visible:-outline-offset-2 focus-visible:outline-scaps-page"
            {...handlers}
          />
        </div>
      )}

      {view === 'loading' && (
        <p aria-hidden="true" className={`${noteClassName} flex items-center gap-2`}>
          <Spinner className="size-3" />
          Cargando 3D…
          {progress !== null && <span className="tabular-nums">{progress} %</span>}
        </p>
      )}
      {view === '3d' && (
        <p
          aria-hidden="true"
          className={`${noteClassName} transition-opacity duration-300 ${hint.rotated && !hint.viewerFocused ? 'opacity-0' : ''}`}
        >
          {rotateHintText(hint.viewerFocused)}
        </p>
      )}
      {failure && (
        <p role="alert" className={noteClassName}>
          {VIEWER_FAILURE_TEXT[failure]}
          {/* Un archivo del visor que no llega no vuelve solo: hace falta la página nueva. */}
          {failure === 'viewer' && (
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="pointer-events-auto -my-3.5 ml-2 py-3.5 font-medium text-scaps-text underline underline-offset-2"
            >
              Recargar la página
            </button>
          )}
        </p>
      )}
      {/* Para lectores de pantalla: la carga del 3D y cuándo queda listo. */}
      <p role="status" className="sr-only">
        {VIEWER_STATUS[view]}
      </p>
    </>
  );
}
