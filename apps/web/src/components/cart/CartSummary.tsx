import type { Ref } from 'react';
import { Link } from 'react-router';
import CheckoutButton, { type CheckoutProps } from './CheckoutButton';
import LineNotice from '@/components/ui/LineNotice';
import { quietLinkClassName } from '@/components/ui/text-styles';
import { formatPrice } from '@/lib/format';

const REASON_ID = 'cart-checkout-reason';

const cardClassName = 'flex flex-col rounded-scaps border border-scaps-border bg-scaps-card-highlight p-5 md:p-6';

type Props = CheckoutProps & {
  units: number;
  /** La pantalla mira si ya se llegó al resumen, para mostrar o no la barra del celular. */
  ref: Ref<HTMLElement>;
};

/** El resumen del carrito: unidades, total y Finalizar compra. */
export default function CartSummary({ units, total, updating, reason, finishing, onCheckout, ref }: Props) {
  // Se atenúan los valores, que esperan al backend; los rótulos no.
  const valueClassName = `transition-opacity duration-200 motion-reduce:transition-none ${updating ? 'opacity-50' : ''}`;

  return (
    // sticky: en un carrito largo, el total sigue a la vista mientras se recorren las líneas.
    <aside ref={ref} aria-labelledby="cart-summary-title" className={`${cardClassName} lg:sticky lg:top-8`}>
      <h2 id="cart-summary-title" className="font-display text-2xl font-medium text-scaps-text">
        Resumen
      </h2>
      {/* Los dos números salen del carrito que mandó la API: acá no se suma nada. */}
      <dl aria-busy={updating} className="mt-3">
        <div className="flex items-baseline justify-between gap-4 border-b border-scaps-border py-3 text-sm">
          <dt className="text-scaps-text-secondary">Unidades</dt>
          <dd className={`font-medium text-scaps-text tabular-nums ${valueClassName}`}>{units}</dd>
        </div>
        <div className="flex flex-wrap items-baseline justify-between gap-x-4 pt-4">
          <dt className="text-base font-medium text-scaps-text">Total</dt>
          <dd className={`min-w-0 text-2xl font-medium wrap-break-word text-scaps-text tabular-nums ${valueClassName}`}>{formatPrice(total)}</dd>
        </div>
      </dl>

      {/* El único botón del resumen: Seguir comprando va como enlace, así la acción principal no compite. */}
      <CheckoutButton
        blocked={reason !== null}
        finishing={finishing}
        onCheckout={onCheckout}
        aria-describedby={reason ? REASON_ID : undefined}
        className="mt-6"
      />
      {reason && (
        <div id={REASON_ID} className="mt-3">
          <LineNotice>{reason}</LineNotice>
        </div>
      )}
      <Link to="/catalogo" className={`mt-5 self-center text-sm ${quietLinkClassName}`}>
        Seguir comprando
      </Link>
    </aside>
  );
}

/** Cada bloque mide lo que su parte del resumen: título, Unidades, Total, botón y Seguir comprando. */
export function CartSummarySkeleton() {
  return (
    // Sobre este fondo, el gris de los placeholders casi no se ve: va uno más claro.
    <div className={cardClassName}>
      <div className="flex h-8 items-center">
        <div className="h-5 w-28 rounded-full bg-scaps-border" />
      </div>
      <div className="mt-3 box-content flex h-11 items-center border-b border-scaps-border">
        <div className="h-3 w-full rounded-full bg-scaps-border" />
      </div>
      <div className="flex h-12 items-end">
        <div className="h-6 w-full rounded-full bg-scaps-border" />
      </div>
      <div className="mt-6 h-12 rounded-scaps bg-scaps-border" />
      <div className="mt-5 flex h-8 items-center justify-center">
        <div className="h-3 w-28 rounded-full bg-scaps-border" />
      </div>
    </div>
  );
}
