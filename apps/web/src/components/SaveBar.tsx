import { useCallback, useEffect, useLayoutEffect, useRef } from 'react';
import AlertIcon from './AlertIcon';

type Props = {
  /** El botón de guardar recibe el foco mientras se guarda. */
  saveId: string;
  /** Lo que se cambió y todavía no se guardó: "precio, stock y fotos". Vacío, no hay barra. */
  unsaved: string;
  /** Qué se está haciendo mientras se guarda. null: no se está guardando. */
  progress: string | null;
  /** Por qué no se pudo guardar. */
  problem: string | null;
  onDiscard: () => void;
};

const buttonClassName =
  'flex h-11 items-center justify-center gap-2 rounded-scaps border px-5 text-sm font-medium whitespace-nowrap transition-colors';

function Bar({ saveId, unsaved, progress, problem, onDiscard }: Props) {
  const barRef = useRef<HTMLDivElement>(null);
  const saving = progress !== null;

  // Los avisos de abajo suben lo que mide la barra, y lo que recibe el foco no queda tapado (ver index.css).
  const measure = useCallback(() => {
    const bar = barRef.current;
    if (!bar) return;
    const fixed = getComputedStyle(bar.parentElement ?? bar).position === 'sticky';
    document.documentElement.style.setProperty('--bottom-inset', `${fixed ? bar.offsetHeight : 0}px`);
  }, []);

  // Con cada cambio de texto, antes de que un campo reciba el foco; el observer cubre el giro del celular.
  useLayoutEffect(measure);
  useEffect(() => {
    if (!barRef.current) return;
    const observer = new ResizeObserver(measure);
    observer.observe(barRef.current);
    return () => {
      observer.disconnect();
      document.documentElement.style.removeProperty('--bottom-inset');
    };
  }, [measure]);

  return (
    <div
      ref={barRef}
      className="pointer-events-auto border-t border-scaps-border-input bg-scaps-card-highlight px-6 py-3.5 transition-[translate] duration-200 ease-out motion-reduce:transition-none lg:px-12 starting:translate-y-full"
    >
      <div className="mx-auto flex max-w-311 flex-col gap-x-6 gap-y-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex min-w-0 flex-col gap-1 text-sm">
          {/* Siempre montados: un lector de pantalla solo anuncia lo que cambia en un lugar que ya conocía. */}
          <div role="alert">
            {problem && (
              <p className="flex gap-2 text-scaps-text">
                <AlertIcon className="mt-0.5 size-4 shrink-0 text-scaps-warning" />
                <span className="min-w-0 wrap-break-word">{problem}</span>
              </p>
            )}
          </div>
          <p role="status" className="text-scaps-text-secondary">
            {progress ?? `Sin guardar: ${unsaved}`}
          </p>
        </div>

        <div className="flex shrink-0 gap-3">
          <button
            type="button"
            aria-disabled={saving}
            onClick={() => {
              if (!saving) onDiscard();
            }}
            className={`${buttonClassName} ${saving ? 'cursor-not-allowed border-scaps-border text-scaps-text-annotation' : 'border-scaps-danger/70 text-scaps-danger hover:border-scaps-danger hover:bg-scaps-danger/10'}`}
          >
            Descartar
          </button>
          <button
            id={saveId}
            type="submit"
            aria-disabled={saving}
            className={`${buttonClassName} min-w-38 border-scaps-edit bg-scaps-edit text-scaps-page hover:border-scaps-edit/85 hover:bg-scaps-edit/85 max-sm:flex-1 ${saving ? 'cursor-progress' : ''}`}
          >
            {saving && (
              <span
                aria-hidden="true"
                className="size-3.5 animate-spin rounded-full border-2 border-current/30 border-t-current motion-reduce:animate-none"
              />
            )}
            {saving ? 'Guardando…' : 'Guardar cambios'}
          </button>
        </div>
      </div>
    </div>
  );
}

/**
 * Guardar y Descartar, al pie de la pantalla desde el primer cambio. Va al final del <form>. El lugar está
 * reservado siempre: nada salta cuando aparece. En una pantalla muy baja no queda fija, taparía la mitad.
 */
export default function SaveBar(props: Props) {
  return (
    <div className="pointer-events-none z-30 -mx-6 mt-auto flex min-h-20 flex-col justify-end overflow-y-clip lg:-mx-12 [@media(min-height:30rem)]:sticky [@media(min-height:30rem)]:-bottom-px">
      {props.unsaved !== '' && <Bar {...props} />}
    </div>
  );
}
