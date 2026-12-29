import { useRef } from 'react';
import { Link } from 'react-router';
import { buttonClassName } from '@/components/ui/button';
import Dialog from '@/components/ui/Dialog';
import FormAlert from '@/components/ui/FormAlert';
import LoginForm from './LoginForm';
import { SLOW_SERVER_MESSAGE } from '@/components/layout/SlowServerNotice';
import { useRequestStore } from '@/stores/request-store';
import { useSessionStore } from '@/stores/session-store';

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

  // El segundo Atrás de Android lo cierra aunque el primero se haya cancelado.
  function handleClose() {
    if (open) dialogRef.current?.showModal();
  }

  return (
    <Dialog
      ref={dialogRef}
      open={open}
      title={sessionError ? 'No pudimos verificar tu sesión' : 'Tu sesión venció'}
      titleId="session-dialog-title"
      fieldId="password" // el email ya está puesto
      locked
      narrow
      onClose={handleClose}
    >
      {/* Solo abierto: cada vez arranca con la contraseña vacía. */}
      {open &&
        (sessionError ? (
          <>
            <p className="mt-3 text-sm leading-relaxed text-scaps-text-secondary">Lo que estabas haciendo sigue acá.</p>
            <div className="mt-6 flex flex-col gap-4">
              <FormAlert messages={sessionError.messages} />
              <button type="button" onClick={() => void useSessionStore.getState().hydrate()} className={buttonClassName('primary')}>
                Reintentar
              </button>
              <Link to="/" className={buttonClassName('secondary')}>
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
              <Link to="/" className={buttonClassName('secondary')}>
                Salir del panel
              </Link>
            </LoginForm>
          </>
        ))}
    </Dialog>
  );
}
