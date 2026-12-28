import { useLocation, useMatch } from 'react-router';
import { useRequestStore } from '../stores/request-store';

// Se monta una sola vez en App y cubre toda la app: cualquier llamada que pase
// de 5 segundos lo muestra.

export const SLOW_SERVER_MESSAGE =
  'El servidor se está despertando. Puede demorar hasta un minuto.';

export default function SlowServerNotice() {
  const isSlow = useRequestStore((state) => state.isSlow);
  const { pathname } = useLocation();
  // /pedido lo dice dentro de su card: acá abajo taparía las acciones.
  const inOrder = useMatch('/pedido') !== null;

  // La landing lo dice dentro de su escena: acá abajo taparía el cartel y el botón.
  if (!isSlow || pathname === '/' || inOrder) return null;

  return (
    // inset-x + mx-auto + w-fit y no left-1/2, que lo limita a media pantalla.
    // pointer-events-none: deja pasar los clics a lo que queda debajo.
    // Con la barra fija del carrito a la vista (celular), sube para no taparla.
    // --bottom-inset: lo que mide la barra de guardar del panel, si está (ver index.css).
    <div
      role="status"
      aria-live="polite"
      className="pointer-events-none fixed inset-x-4 bottom-[calc(1rem+var(--bottom-inset))] z-50 mx-auto w-fit max-w-xl rounded-scaps border border-scaps-border-input bg-scaps-card-highlight px-4 py-3 text-center text-sm text-scaps-text bottom-bar:[html:has([data-bottom-bar])_&]:bottom-32"
    >
      {SLOW_SERVER_MESSAGE}
    </div>
  );
}
