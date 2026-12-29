import { useEffect, useRef, type KeyboardEvent } from 'react';
import { Link } from 'react-router';
import FormAlert from '@/components/ui/FormAlert';
import LoginForm from './LoginForm';
import { SLOW_SERVER_MESSAGE } from '@/components/layout/SlowServerNotice';
import { focusField, isTouchScreen } from '@/lib/forms';
import { useRequestStore } from '@/stores/request-store';
import { useSessionStore } from '@/stores/session-store';

const TITLE_ID = 'session-dialog-title';

const buttonClassName =
  'flex h-12 items-center justify-center rounded-scaps border px-6 text-sm font-medium transition-colors hover:bg-scaps-card-highlight';
const retryClassName = `${buttonClassName} border-scaps-border-primary text-scaps-text-on-primary`;
const leaveClassName = `${buttonClassName} border-scaps-border-input text-scaps-text-secondary hover:border-scaps-border-primary hover:text-scaps-text-on-primary`;

/**
 * Encima de una pantalla del panel que se quedó sin sesión: se ingresa acá mismo y lo que se estaba
 * cargando sigue ahí. Lo monta RequireAuth. No se cierra con Esc: debajo no se puede guardar nada.
 */
export default function SessionDialog({ email }: { email: string }) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const open = useSessionStore((s) => s.status === 'anonymous');
  // Otra pestaña ingresó y acá no se pudo verificar: la sesión puede estar bien, se reintenta.
  const sessionError = useSessionStore((s) => s.sessionError);
  const isSlow = useRequestStore((s) => s.isSlow);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (open && !dialog.open) {
      dialog.showModal();
      // El email ya está puesto. En el celular, el teclado taparía el diálogo apenas aparece.
      focusField(isTouchScreen() ? TITLE_ID : 'password');
    }
    if (!open && dialog.open) dialog.close();
  }, [open]);

  function handleKeyDown(event: KeyboardEvent) {
    if (event.key === 'Escape') event.preventDefault();
  }

  // El segundo Atrás de Android lo cierra aunque el primero se haya cancelado.
  function handleClose() {
    if (open) dialogRef.current?.showModal();
  }

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={TITLE_ID}
      onCancel={(e) => e.preventDefault()}
      onKeyDown={handleKeyDown}
      onClose={handleClose}
      // Con la forma y el fundido de ConfirmDialog.
      className="m-auto w-[calc(100%-2rem)] max-w-110 rounded-scaps border border-scaps-border bg-scaps-card p-6 text-scaps-text shadow-2xl shadow-black/60 transition-[opacity,translate] duration-200 ease-out backdrop:bg-scaps-page/80 backdrop:backdrop-blur-sm starting:open:translate-y-2 starting:open:opacity-0 motion-reduce:transition-none sm:p-8"
    >
      {/* Solo abierto: cada vez arranca con la contraseña vacía. */}
      {open && (
        <>
          <h2
            id={TITLE_ID}
            tabIndex={-1}
            className="font-display text-[1.75rem] leading-tight font-medium text-scaps-text outline-none"
          >
            {sessionError ? 'No pudimos verificar tu sesión' : 'Tu sesión venció'}
          </h2>

          {sessionError ? (
            <>
              <p className="mt-3 text-sm leading-relaxed text-scaps-text-secondary">Lo que estabas haciendo sigue acá.</p>
              <div className="mt-6 flex flex-col gap-4">
                <FormAlert messages={sessionError.messages} />
                <button type="button" onClick={() => void useSessionStore.getState().hydrate()} className={retryClassName}>
                  Reintentar
                </button>
                <Link to="/" className={leaveClassName}>
                  Salir del panel
                </Link>
              </div>
            </>
          ) : (
            <>
              <p className="mt-3 text-sm leading-relaxed text-scaps-text-secondary">
                Ingresá de nuevo para seguir donde estabas.
              </p>
              <LoginForm initialEmail={email}>
                {/* El aviso flotante queda debajo del diálogo: se dice acá. */}
                {isSlow && (
                  <p role="status" className="text-sm text-scaps-text-secondary">
                    {SLOW_SERVER_MESSAGE}
                  </p>
                )}
                {/* Un enlace y no un cierre de sesión: si hay cambios sin guardar, pregunta. */}
                <Link to="/" className={leaveClassName}>
                  Salir del panel
                </Link>
              </LoginForm>
            </>
          )}
        </>
      )}
    </dialog>
  );
}
