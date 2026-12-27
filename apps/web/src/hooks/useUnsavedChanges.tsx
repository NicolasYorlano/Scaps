import { useEffect, useRef, useState } from 'react';
import { useBlocker, type Blocker } from 'react-router';
import ConfirmDialog from '../components/ConfirmDialog';

/**
 * Pregunta antes de salir con cambios sin guardar; al recargar o cerrar la pestaña, el aviso es el del navegador.
 * La pantalla dibuja `dialog`. Va uno solo por pantalla: el router atiende un único bloqueo a la vez.
 */
export function useUnsavedChanges(dirty: boolean) {
  // Ya se decidió salir. Un ref y no un estado: el router vuelve a preguntar antes del próximo render.
  const leaving = useRef(false);
  const blocker = useBlocker(
    ({ currentLocation, nextLocation }) =>
      dirty && !leaving.current && currentLocation.pathname !== nextLocation.pathname,
  );
  // La salida que se descartó. El router demora en soltarla: si en el medio llega otra, sin esto el diálogo
  // no se volvería a abrir y la pantalla quedaría frenada.
  const [dismissed, setDismissed] = useState<Blocker['location']>();

  useEffect(() => {
    if (!dirty) return;
    const warn = (event: BeforeUnloadEvent) => event.preventDefault();
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [dirty]);

  /** La próxima navegación no pregunta: para salir después de guardar, con el formulario todavía lleno. */
  function allowLeave() {
    leaving.current = true;
  }

  function confirm(): Promise<void> {
    allowLeave();
    blocker.proceed?.();
    return Promise.resolve();
  }

  function close() {
    // El diálogo también se cierra al confirmar. Con Atrás la salida todavía está en curso: cancelarla acá la frenaría de nuevo.
    if (leaving.current) return;
    setDismissed(blocker.location);
    blocker.reset?.();
  }

  const dialog = (
    <ConfirmDialog
      // Si se terminó de guardar mientras preguntaba, ya no hay nada que perder: se cierra.
      open={blocker.state === 'blocked' && blocker.location !== dismissed && dirty}
      title="¿Salir sin guardar?"
      message={<p>Los cambios que hiciste en esta pantalla se pierden.</p>}
      confirmLabel="Salir sin guardar"
      cancelLabel="Seguir editando"
      onConfirm={confirm}
      onClose={close}
    />
  );

  return { dialog, allowLeave };
}
