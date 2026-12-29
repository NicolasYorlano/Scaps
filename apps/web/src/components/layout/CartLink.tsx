import { NavLink } from 'react-router';
import CartIcon from '@/components/icons/CartIcon';
import { useCartStatus, useCartUnitCount } from '@/stores/cart-store';

type Props = {
  onNavigate: () => void;
  className?: string;
};

/**
 * El carrito de la barra. Sin texto: el número va en el aria-label, porque el globito solo no lo
 * anuncia un lector de pantalla.
 */
export default function CartLink({ onNavigate, className = '' }: Props) {
  const units = useCartUnitCount();
  // Hasta que el carrito carga, o si la carga falló, no se sabe cuántas hay: no se afirma un 0.
  const loaded = useCartStatus() === 'ready';
  const hasBadge = units > 0;

  return (
    <NavLink
      to="/carrito"
      aria-label={loaded ? `Carrito, ${units} ${units === 1 ? 'unidad' : 'unidades'}` : 'Carrito'}
      onClick={onNavigate}
      // 44 px de área táctil con un ícono de 20; el margen negativo no agranda la barra.
      // Con globito, la caja se corre 5 px: el anillo de foco queda centrado en el ícono con su globito.
      className={({ isActive }) =>
        `relative -my-0.5 block h-11 w-11 shrink-0 transition-colors ${hasBadge ? 'translate-x-1.25' : ''} ${
          isActive ? 'text-scaps-text' : 'text-scaps-text-secondary hover:text-scaps-text'
        } ${className}`
      }
    >
      {({ isActive }) => (
        // El contenido vuelve esos 5 px: en pantalla solo se mueve la caja.
        <span
          className={`absolute inset-0 flex items-center justify-center ${hasBadge ? '-translate-x-1.25' : ''}`}
        >
          <CartIcon className="h-5 w-5" />
          {/* Sección activa: la misma raya que subraya a los demás enlaces. */}
          {isActive && (
            <span className="absolute inset-x-3 bottom-2 border-b border-scaps-border-primary" />
          )}
          {hasBadge && (
            <span
              aria-hidden="true"
              className="absolute top-1.5 left-6 h-4.5 min-w-4.5 rounded-full bg-scaps-text px-1 text-center text-[0.6875rem] leading-4.5 font-medium text-scaps-page"
            >
              {units > 99 ? '99+' : units}
            </span>
          )}
        </span>
      )}
    </NavLink>
  );
}
