import { useEffect, useRef, useState } from 'react';
import { useBlocker, type Blocker } from 'react-router';
import ConfirmDialog from '@/components/ui/ConfirmDialog';

// Cerrar sesión no es una navegación y el router no la frena: la barra la pide con leaveSafely y pregunta
// la pantalla que tenga cambios sin guardar, si hay una.
let askFirst: ((leave: () => void) => void) | null = null;

/** Sale con `leave`. Si hay cambios sin guardar, antes pregunta. */
export function leaveSafely(leave: () => void): void {
  if (askFirst) askFirst(leave);
  else leave();
}

/** Lo que dice el aviso: en la edición se pierden cambios y en el alta, el producto entero. */
type LeaveTexts = { title: string; message: string; confirmLabel: string; cancelLabel: string };

/**
 * Pregunta antes de salir con cambios sin guardar; al recargar o cerrar la pestaña, el aviso es el del navegador.
 * La pantalla dibuja `dialog`. Va uno solo por pantalla: el router atiende un único bloqueo a la vez.
 */
export function useUnsavedChanges(dirty: boolean, { title, message, confirmLabel, cancelLabel }: LeaveTexts) {
  // Ya se decidió salir. Un ref y no un estado: el router vuelve a preguntar antes del próximo render.
  const leaving = useRef(false);
  const blocker = useBlocker(
    ({ currentLocation, nextLocation }) =>
      dirty && !leaving.current && currentLocation.pathname !== nextLocation.pathname,
  );
  // La salida que se descartó. El router demora en soltarla: si en el medio llega otra, sin esto el diálogo
  // no se volvería a abrir y la pantalla quedaría frenada.
  const [dismissed, setDismissed] = useState<Blocker['location']>();
  // La salida que llegó por leaveSafely y espera la respuesta.
  const [pending, setPending] = useState<(() => void) | null>(null);

  useEffect(() => {
    if (!dirty) return;
    const warn = (event: BeforeUnloadEvent) => event.preventDefault();
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [dirty]);

  useEffect(() => {
    if (!dirty) return;
    // Con función: a un estado, una función suelta React la llamaría.
    askFirst = (leave) => setPending(() => leave);
    return () => {
      askFirst = null;
    };
  }, [dirty]);

  /** La próxima navegación no pregunta: para salir después de guardar, con el formulario todavía lleno. */
  function allowLeave() {
    leaving.current = true;
  }

  function confirm(): Promise<void> {
    allowLeave();
    if (pending) pending();
    else blocker.proceed?.();
    return Promise.resolve();
  }

  function close() {
    // El diálogo también se cierra al confirmar. Con Atrás la salida todavía está en curso: cancelarla acá la frenaría de nuevo.
    if (leaving.current) return;
    setPending(null);
    setDismissed(blocker.location);
    blocker.reset?.();
  }

  const dialog = (
    <ConfirmDialog
      // Si se terminó de guardar mientras preguntaba, ya no hay nada que perder: se cierra.
      open={dirty && (pending !== null || (blocker.state === 'blocked' && blocker.location !== dismissed))}
      title={title}
      message={<p>{message}</p>}
      confirmLabel={confirmLabel}
      cancelLabel={cancelLabel}
      onConfirm={confirm}
      onClose={close}
    />
  );

  return { dialog, allowLeave };
}
