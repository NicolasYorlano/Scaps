import { useId, useRef, useState, type ReactNode } from 'react';
import { buttonClassName } from './button';
import Dialog, { DialogActions } from './Dialog';
import FormAlert from './FormAlert';
import Spinner from './Spinner';
import { toApiError, type ApiError } from '@/lib/api';

type Props = {
  open: boolean;
  title: string;
  message: ReactNode;
  /** Lo que hace el botón, por ejemplo "Dar de baja". */
  confirmLabel: string;
  /** El color de lo que se confirma: rojo si saca algo, amarillo para destacar. */
  tone?: 'danger' | 'feature';
  cancelLabel?: string;
  /** Rechaza si falla (como api.delete): el error se muestra adentro y el diálogo sigue abierto. */
  onConfirm: () => Promise<unknown>;
  onClose: () => void;
};

/**
 * Pide confirmación antes de una acción que no se deshace sola. Para la baja, destacar,
 * descartar los cambios y salir sin guardar.
 */
export default function ConfirmDialog({open, title, message, confirmLabel, tone = 'danger', cancelLabel, onConfirm, onClose}: Props) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  const messageId = useId();
  const [running, setRunning] = useState(false);
  const [error, setError] = useState<ApiError | null>(null);

  async function handleConfirm() {
    if (running) return; // aria-disabled no frena el clic
    setRunning(true);
    setError(null);
    try {
      await onConfirm();
      dialogRef.current?.close();
    } catch (e) {
      setError(toApiError(e));
    } finally {
      setRunning(false);
    }
  }

  // Se vuelve a abrir limpio, sin el error de la vez anterior.
  function handleClose() {
    setError(null);
    onClose();
  }

  return (
    <Dialog ref={dialogRef} open={open} title={title} titleId={titleId} describedBy={messageId} locked={running} onClose={handleClose}>
      <div
        id={messageId}
        className="mt-3 flex flex-col gap-2 text-sm leading-relaxed wrap-break-word text-scaps-text-secondary"
      >
        {message}
      </div>

      {error && (
        <div className="mt-5">
          <FormAlert messages={error.messages} />
        </div>
      )}

      <DialogActions cancelLabel={cancelLabel} locked={running} onCancel={() => dialogRef.current?.close()}>
        <button
          type="button"
          aria-disabled={running}
          onClick={() => void handleConfirm()}
          className={`${buttonClassName(tone)} gap-2 ${running ? 'cursor-progress' : ''}`}
        >
          {running && <Spinner />}
          {confirmLabel}
        </button>
      </DialogActions>
    </Dialog>
  );
}
