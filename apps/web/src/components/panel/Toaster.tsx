import { useEffect, useState } from 'react';
import AlertIcon from '@/components/icons/AlertIcon';
import StoreLink from './StoreLink';
import { focusField } from '@/lib/forms';
import { useRequestStore } from '@/stores/request-store';
import { useToastStore, type Toast } from '@/stores/toast-store';

const VISIBLE_MS = 6000;
// Con un enlace para tocar, hace falta más tiempo.
const LINK_VISIBLE_MS = 10_000;

function ToastCard({ toast }: { toast: Toast }) {
  const dismiss = useToastStore((s) => s.dismiss);
  // Con el mouse o el foco encima, no se va.
  const [held, setHeld] = useState(false);
  const stays = held || toast.error;

  useEffect(() => {
    if (stays) return;
    const timer = setTimeout(dismiss, toast.link ? LINK_VISIBLE_MS : VISIBLE_MS);
    return () => clearTimeout(timer);
  }, [stays, toast.link, dismiss]);

  function close() {
    dismiss();
    // El botón desaparece: el foco va al contenido en vez de perderse.
    focusField('contenido', { preventScroll: true });
  }

  return (
    <div
      onMouseEnter={() => setHeld(true)}
      onMouseLeave={() => setHeld(false)}
      onFocus={() => setHeld(true)}
      onBlur={() => setHeld(false)}
      className="pointer-events-auto flex max-w-xl items-center gap-3 rounded-scaps border border-scaps-border-input bg-scaps-card-highlight py-0.5 pr-0.5 pl-4 text-sm text-scaps-text shadow-xl shadow-black/50 transition-[opacity,translate] duration-200 ease-out starting:translate-y-2 starting:opacity-0 motion-reduce:transition-none"
    >
      {toast.error && <AlertIcon className="size-4 shrink-0" />}
      <div className="flex min-w-0 flex-wrap items-center gap-x-4 py-2.5">
        <span className="min-w-0 wrap-break-word">{toast.message}</span>
        {toast.link && (
          <StoreLink to={toast.link.to} className="-my-3 py-3 font-medium underline underline-offset-4">
            {toast.link.label}
          </StoreLink>
        )}
      </div>
      <button
        type="button"
        aria-label="Cerrar el aviso"
        onClick={close}
        className="ml-auto flex size-11 shrink-0 items-center justify-center rounded-scaps text-scaps-text-muted transition-colors hover:text-scaps-text"
      >
        <svg aria-hidden="true" viewBox="0 0 12 12" className="size-3 fill-none stroke-current stroke-[1.5]">
          <path d="M2.5 2.5l7 7M9.5 2.5l-7 7" strokeLinecap="round" />
        </svg>
      </button>
    </div>
  );
}

/** Los avisos breves, abajo y al centro. App lo monta una sola vez para todo el panel. */
export default function Toaster() {
  const toast = useToastStore((s) => s.toast);
  const dismiss = useToastStore((s) => s.dismiss);
  const isSlow = useRequestStore((s) => s.isSlow);
  const card = toast && <ToastCard key={toast.id} toast={toast} />;

  // Al salir del panel el aviso se va: si no, volvería a aparecer en la próxima visita.
  useEffect(() => dismiss, [dismiss]);

  return (
    // Las dos regiones están siempre: un lector de pantalla solo anuncia lo que aparece en una que ya conocía.
    // Con el aviso de servidor lento a la vista (SlowServerNotice), sube para no taparlo.
    // --bottom-inset: lo que mide la barra de guardar del panel, si está (ver index.css).
    <div
      className={`pointer-events-none fixed inset-x-4 z-40 flex justify-center ${isSlow ? 'bottom-[calc(5rem+var(--bottom-inset))]' : 'bottom-[calc(1rem+var(--bottom-inset))]'}`}
    >
      <div role="status">{toast?.error ? null : card}</div>
      <div role="alert">{toast?.error ? card : null}</div>
    </div>
  );
}
