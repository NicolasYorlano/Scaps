import { useCallback, useEffect, useLayoutEffect, useRef } from 'react';
import AlertIcon from '@/components/icons/AlertIcon';
import { buttonClassName, buttonShapeClassName } from '@/components/ui/button';
import Spinner from '@/components/ui/Spinner';

type Props = {
  /** El botón principal recibe el foco mientras se guarda. */
  saveId: string;
  /** Lo que dice el botón principal, quieto y mientras se guarda. */
  saveLabel: string;
  savingLabel: string;
  /** Al lado de los botones: qué falta guardar, o qué va a pasar. */
  status: string;
  /** Qué se está haciendo mientras se guarda. null: no se está guardando. */
  progress: string | null;
  /** Por qué no se pudo guardar. */
  problem: string | null;
  /** El otro botón. En rojo si con él se pierde lo hecho. */
  secondary: { label: string; danger?: boolean; onClick: () => void };
};

// Con colores propios: la barra ya tiene el fondo del hover de los otros botones.
const cancelClassName = `${buttonShapeClassName('sm')} border-scaps-border-input text-scaps-text-secondary hover:border-scaps-border-primary hover:bg-scaps-card hover:text-scaps-text-on-primary`;

function Bar({ saveId, saveLabel, savingLabel, status, progress, problem, secondary }: Props) {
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
            {progress ?? status}
          </p>
        </div>

        <div className="flex shrink-0 gap-3">
          <button
            type="button"
            aria-disabled={saving}
            onClick={() => {
              if (!saving) secondary.onClick();
            }}
            className={saving ? `${buttonClassName('off', 'sm')} cursor-not-allowed` : secondary.danger ? buttonClassName('danger', 'sm') : cancelClassName}
          >
            {secondary.label}
          </button>
          <button
            id={saveId}
            type="submit"
            aria-disabled={saving}
            className={`${buttonClassName('edit', 'sm')} min-w-38 gap-2 max-sm:flex-1 ${saving ? 'cursor-progress' : ''}`}
          >
            {saving && <Spinner />}
            {saving ? savingLabel : saveLabel}
          </button>
        </div>
      </div>
    </div>
  );
}

/**
 * Los botones del alta y de la edición, al pie de la pantalla. Va al final del <form>. El lugar está reservado
 * siempre: con `hidden`, nada salta cuando aparece. En una pantalla muy baja no queda fija, taparía la mitad.
 */
export default function SaveBar({ hidden = false, ...props }: Props & { hidden?: boolean }) {
  return (
    <div className="pointer-events-none z-30 -mx-6 mt-auto flex min-h-31.25 flex-col justify-end overflow-y-clip pt-4 sm:min-h-24.25 sm:pt-6 lg:-mx-12 [@media(min-height:30rem)]:sticky [@media(min-height:30rem)]:-bottom-px">
      {!hidden && <Bar {...props} />}
    </div>
  );
}
