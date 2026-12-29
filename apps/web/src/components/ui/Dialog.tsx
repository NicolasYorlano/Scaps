import { useEffect, type KeyboardEvent, type ReactNode, type RefObject, type SyntheticEvent } from 'react';
import { buttonClassName } from './button';
import { focusField, isTouchScreen } from '@/lib/forms';

type Props = {
  /** Para cerrarlo, con close(): el foco vuelve solo a donde estaba. */
  ref: RefObject<HTMLDialogElement | null>;
  open: boolean;
  title: string;
  titleId: string;
  /** El campo que recibe el foco al abrir. Sin campo, lo recibe el primer botón. */
  fieldId?: string;
  describedBy?: string;
  /** Esc no lo cierra: por ejemplo, con algo en curso. */
  locked?: boolean;
  narrow?: boolean;
  onClose: () => void;
  children: ReactNode;
};

/** Lo común de los diálogos: abrir, cerrar, la forma y el título. Es un <dialog> modal, como PhotoLightbox. */
export default function Dialog({ref, open, title, titleId, fieldId, describedBy, locked = false, narrow = false, onClose, children}: Props) {
  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (open && !dialog.open) {
      dialog.showModal();
      // En el celular, el teclado taparía el diálogo apenas aparece.
      if (fieldId) focusField(isTouchScreen() ? titleId : fieldId);
    }
    if (!open && dialog.open) dialog.close();
  }, [ref, open, titleId, fieldId]);

  // Trabado, Esc no cierra. El keydown cubre a Chrome, que
  // deja pasar el segundo Esc aunque el cancel se cancele.
  function handleCancel(event: SyntheticEvent) {
    if (locked) event.preventDefault();
  }

  function handleKeyDown(event: KeyboardEvent) {
    if (locked && event.key === 'Escape') event.preventDefault();
  }

  return (
    <dialog
      ref={ref}
      aria-labelledby={titleId}
      aria-describedby={describedBy}
      onCancel={handleCancel}
      onKeyDown={handleKeyDown}
      onClose={onClose}
      // Aparece con un fundido corto; sin animación si el sistema pide menos movimiento.
      className={`m-auto w-[calc(100%-2rem)] ${narrow ? 'max-w-110' : 'max-w-120'} rounded-scaps border border-scaps-border bg-scaps-card p-6 text-scaps-text shadow-2xl shadow-black/60 transition-[opacity,translate] duration-200 ease-out backdrop:bg-scaps-page/80 backdrop:backdrop-blur-sm starting:open:translate-y-2 starting:open:opacity-0 motion-reduce:transition-none sm:p-8`}
    >
      {/* tabIndex -1 solo si hay un campo: si no, algún navegador le daría el foco al abrir, en lugar de a Cancelar. */}
      <h2
        id={titleId}
        tabIndex={fieldId ? -1 : undefined}
        className="font-display text-[1.75rem] leading-tight font-medium wrap-break-word text-scaps-text outline-none"
      >
        {title}
      </h2>
      {children}
    </dialog>
  );
}

type ActionsProps = {
  cancelLabel?: string;
  /** Lo que se confirmó está en curso: no se puede cancelar. */
  locked: boolean;
  onCancel: () => void;
  /** El botón que confirma. */
  children: ReactNode;
};

/** El pie de un diálogo: Cancelar y el botón que confirma. */
export function DialogActions({ cancelLabel = 'Cancelar', locked, onCancel, children }: ActionsProps) {
  return (
    // Cancelar va primero en el DOM: es donde cae el foco al abrir, así un Enter apurado no confirma.
    <div className="mt-6 flex flex-col gap-3 border-t border-scaps-border-row pt-6 sm:flex-row sm:justify-end sm:*:min-w-36">
      <button
        type="button"
        aria-disabled={locked}
        onClick={() => {
          if (!locked) onCancel();
        }}
        className={`${buttonClassName(locked ? 'off' : 'secondary')} ${locked ? 'cursor-not-allowed' : ''}`}
      >
        {cancelLabel}
      </button>
      {children}
    </div>
  );
}
