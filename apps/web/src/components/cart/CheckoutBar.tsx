import CheckoutButton, { type CheckoutProps } from './CheckoutButton';
import { formatPrice } from '@/lib/format';

/**
 * En el celular, hasta llegar al resumen, el total y Finalizar compra acompañan al pie de la
 * pantalla. Repite al resumen, así que va fuera del Tab y de los lectores de pantalla.
 */
export default function CheckoutBar({ total, updating, reason, finishing, onCheckout, hidden }: CheckoutProps & { hidden: boolean }) {
  return (
    // bottom-bar: se dibuja solo donde entra (ver index.css).
    // data-bottom-bar: el aviso de servidor lento sube para no taparla.
    <div
      aria-hidden="true"
      data-bottom-bar={hidden ? undefined : ''}
      className={`fixed inset-x-0 bottom-0 z-40 hidden border-t border-scaps-border bg-scaps-card-highlight px-6 py-3 transition-transform duration-200 motion-reduce:transition-none bottom-bar:block ${hidden ? 'pointer-events-none translate-y-full' : ''}`}
    >
      {reason && <p className="mb-2 text-xs text-scaps-text-secondary">{reason}</p>}
      {/* flex-wrap: con la letra agrandada el botón pasa abajo en vez de recortar el total. */}
      <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
        <p className="flex flex-col whitespace-nowrap">
          <span className="text-xs text-scaps-text-muted">Total</span>
          <span
            className={`text-lg font-medium text-scaps-text tabular-nums transition-opacity duration-200 motion-reduce:transition-none ${updating ? 'opacity-50' : ''}`}
          >
            {formatPrice(total)}
          </span>
        </p>
        {/* onMouseDown: el clic no le da el foco, que quedaría dentro de algo oculto para los lectores de pantalla. */}
        <CheckoutButton
          blocked={reason !== null}
          finishing={finishing}
          onCheckout={onCheckout}
          tabIndex={-1}
          onMouseDown={(event) => event.preventDefault()}
          className="ml-auto shrink-0"
        />
      </div>
    </div>
  );
}
