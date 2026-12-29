import CartLine, { CartLineSkeleton } from './CartLine';
import type { LineFailure } from '@/hooks/cart/useLineChanges';
import type { CartItem } from '@/types/cart';

// @container: el encabezado y las líneas se acomodan a este ancho.
const cardClassName = '@container rounded-scaps border border-scaps-border bg-scaps-card';
// Las columnas del encabezado coinciden con las de una línea en una fila.
const headerClassName =
  'hidden grid-cols-[minmax(0,1fr)_9rem_7rem_5rem] gap-x-6 rounded-t-scaps-inner border-b border-scaps-border-row bg-scaps-card-highlight px-6 py-3 text-xs font-medium tracking-wider text-scaps-text-muted uppercase @3xl:grid';

type Props = {
  items: CartItem[];
  /** Por línea, la cantidad elegida que el backend todavía no confirmó. */
  drafts: Record<string, number>;
  /** Las líneas que se están quitando. */
  removing: Record<string, true>;
  failure: LineFailure | null;
  onQuantityChange: (item: CartItem, index: number, quantity: number) => void;
  onRemove: (item: CartItem, index: number) => void;
};

/** Las líneas del carrito, con el encabezado de las columnas cuando entran en una fila. */
export default function CartList({ items, drafts, removing, failure, onQuantityChange, onRemove }: Props) {
  return (
    <section aria-labelledby="cart-items-title" className={cardClassName}>
      <h2 id="cart-items-title" className="sr-only">
        Productos en tu carrito
      </h2>
      {/* Solo a la vista: cada línea ya nombra lo suyo para un lector de pantalla. */}
      <div aria-hidden="true" className={headerClassName}>
        <span>Producto</span>
        {/* La columna mide lo que el selector: centrada, queda sobre el número. */}
        <span className="text-center">Cantidad</span>
        <span className="text-right">Subtotal</span>
      </div>
      {/* Vienen ordenadas por nombre desde la API: cambiar una cantidad no mueve la línea. */}
      <ul className="divide-y divide-scaps-border-row">
        {items.map((item, index) => (
          <CartLine
            key={item.id}
            item={item}
            draft={drafts[item.id]}
            removing={item.id in removing}
            failure={failure?.itemId === item.id ? failure.message : null}
            onQuantityChange={(quantity) => onQuantityChange(item, index, quantity)}
            onRemove={() => onRemove(item, index)}
          />
        ))}
      </ul>
    </section>
  );
}

export function CartListSkeleton() {
  return (
    <div className={cardClassName}>
      <div className="box-content hidden h-10 rounded-t-scaps-inner border-b border-scaps-border-row bg-scaps-card-highlight @3xl:block" />
      <ul className="divide-y divide-scaps-border-row">
        {Array.from({ length: 2 }, (_, i) => (
          <CartLineSkeleton key={i} />
        ))}
      </ul>
    </div>
  );
}
