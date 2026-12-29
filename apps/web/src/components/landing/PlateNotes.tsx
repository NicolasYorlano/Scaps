import type { ReactNode } from 'react';
import { SLOW_SERVER_MESSAGE } from '@/components/layout/SlowServerNotice';
import Spinner from '@/components/ui/Spinner';
import { rotateHintText } from '@/components/viewer/viewer-texts';
import { useRequestStore } from '@/stores/request-store';

// Lo que avisa una espera entra con una demora: si el modelo ya estaba en caché, no llega a verse.
const waitClassName = 'transition-opacity delay-200 duration-300 starting:opacity-0';

/** Lo que se lee en el borde del plato: la ayuda para girarla o qué se está esperando. */
function PlateNote({ children, long = false, waiting = false }: { children: ReactNode; long?: boolean; waiting?: boolean }) {
  return (
    // Con fondo propio: tapa el tramo del aro que tiene detrás.
    <p
      className={`bg-scaps-canvas px-3 text-center font-medium text-scaps-text-secondary ${long ? 'w-56 text-xs' : 'text-[0.6875rem] tracking-[0.12em] whitespace-nowrap uppercase'} ${waiting ? waitClassName : ''}`}
    >
      {children}
    </p>
  );
}

type Props = {
  /** Se espera a la API: todavía no se sabe cuál es la destacada. */
  loading: boolean;
  /** Se espera al modelo o al visor. */
  loadingModel: boolean;
  /** Avance de la descarga, de 0 a 100: null hasta saber el tamaño. */
  progress: number | null;
  showHint: boolean;
  viewerFocused: boolean;
};

/** Lo que va por delante de la gorra: la espera y, cuando está lista, cómo girarla. */
export default function PlateNotes({ loading, loadingModel, progress, showHint, viewerFocused }: Props) {
  const isSlow = useRequestStore((state) => state.isSlow);

  return (
    <div aria-hidden="true" className="pointer-events-none absolute inset-0">
      {/* Donde va a aparecer la gorra. */}
      {(loading || loadingModel) && (
        <Spinner
          className={`absolute top-[56%] left-[45.8%] size-11 -translate-1/2 text-scaps-text-secondary lg:size-14 ${waitClassName}`}
        />
      )}
      {/* Las puntas del plato: para dónde gira (animate-arrow-*, en index.css). Con el teclado no hay nada que arrastrar. */}
      {showHint && !viewerFocused && (
        <>
          <svg
            viewBox="0 0 14 12"
            className="absolute top-[84%] left-[-1.2%] h-3 w-3.5 -translate-1/2 fill-none stroke-scaps-text-secondary stroke-[1.5] motion-safe:animate-arrow-left"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path d="M1 10 7 2l6 8" />
          </svg>
          <svg
            viewBox="0 0 14 12"
            className="absolute top-[84%] left-[92.8%] h-3 w-3.5 -translate-1/2 fill-none stroke-scaps-text-secondary stroke-[1.5] motion-safe:animate-arrow-right"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path d="M1 2l6 8 6-8" />
          </svg>
        </>
      )}
      {/* En el frente del plato. */}
      <div className="absolute top-[95.5%] left-[45.8%] -translate-1/2">
        {loading ? (
          // Con el backend dormido puede tardar: el texto y el botón ya están a la vista.
          isSlow ? (
            <PlateNote waiting long>
              {SLOW_SERVER_MESSAGE}
            </PlateNote>
          ) : (
            <PlateNote waiting>Cargando…</PlateNote>
          )
        ) : loadingModel ? (
          <PlateNote waiting>
            Cargando 3D…
            {progress !== null && <span className="tabular-nums"> {progress} %</span>}
          </PlateNote>
        ) : (
          showHint && <PlateNote>{rotateHintText(viewerFocused)}</PlateNote>
        )}
      </div>
    </div>
  );
}
