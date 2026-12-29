import { Link, useLocation } from 'react-router';
import { buttonClassName } from '@/components/ui/button';
import CartIcon from '@/components/icons/CartIcon';
import { actionLinkClassName } from '@/components/ui/text-styles';
import { loginState } from '@/lib/auth/login-redirect';
import { EMPTY_CART_TITLE_ID } from '@/lib/cart/cart';
import { useSessionStore } from '@/stores/session-store';

/** El carrito sin nada adentro. A un visitante le ofrece ingresar: en su cuenta puede tener otro. */
export default function EmptyCart() {
  const isGuest = useSessionStore((s) => s.status === 'anonymous');
  const location = useLocation();

  return (
    <section
      aria-labelledby={EMPTY_CART_TITLE_ID}
      className="mt-6 flex flex-col items-center gap-4 rounded-scaps border border-scaps-border bg-scaps-card px-6 py-16 text-center"
    >
      <span className="mb-2 flex h-16 w-16 items-center justify-center rounded-full border border-scaps-border bg-scaps-canvas text-scaps-text-muted">
        <CartIcon className="h-7 w-7" />
      </span>
      {/* tabIndex -1: recibe el foco al quitar la última línea. */}
      <h2 id={EMPTY_CART_TITLE_ID} tabIndex={-1} className="font-display text-heading text-scaps-text outline-none">
        Tu carrito está vacío
      </h2>
      <Link to="/catalogo" className={`mt-2 ${buttonClassName('primary')}`}>
        Ver catálogo
      </Link>
      {isGuest && (
        <p className="text-sm text-scaps-text-secondary">
          ¿Ya tenés cuenta?{' '}
          {/* Al ingresar desde acá, vuelve acá. */}
          <Link to="/login" state={loginState(location)} className={actionLinkClassName}>
            Ingresá
          </Link>{' '}
          para ver tu carrito.
        </p>
      )}
    </section>
  );
}
