import ProductImage from '@/components/product/ProductImage';
import { formatPrice } from '@/lib/format';
import type { Cart } from '@/types/cart';

// Las medidas que comparten la lista y su esqueleto.
const sectionClassName = 'mt-8 md:short:mt-5';
const rowClassName = 'flex items-center gap-3 py-3 md:short:py-2.5';
const photoClassName = 'w-14 shrink-0 md:short:w-12';

/** Lo que se compra: cada producto con su cantidad y su subtotal, y el total. */
export default function OrderItems({ cart, title }: { cart: Cart; title: string }) {
  return (
    <section aria-labelledby="order-items-title" className={sectionClassName}>
      <h2 id="order-items-title" className="text-xs font-medium tracking-wider text-scaps-text-muted uppercase">
        {title}
      </h2>
      {/* Todo sale tal cual del carrito que mandó la API: acá no se calcula nada. */}
      <ul className="mt-3 divide-y divide-scaps-border-row border-y border-scaps-border-row">
        {cart.items.map((item) => (
          <li key={item.id} className={rowClassName}>
            <div className={photoClassName}>
              <ProductImage image={item.producto.imagen_principal} aspect="square" decorative />
            </div>
            {/* En el celular el nombre usa todo el ancho y el subtotal baja al renglón de la cantidad; */}
            {/* desde sm va a la derecha, centrado con la foto. */}
            <div className="min-w-0 flex-1 sm:grid sm:grid-cols-[minmax(0,1fr)_auto] sm:items-center sm:gap-x-3">
              <p className="line-clamp-3 font-display text-base font-semibold wrap-break-word text-scaps-text sm:col-start-1 sm:row-start-1 sm:line-clamp-2">
                {item.producto.nombre}
              </p>
              {/* flex-wrap: con la letra agrandada el subtotal pasa abajo. contents: desde sm, cada uno a su celda. */}
              <div className="flex flex-wrap items-baseline justify-between gap-x-3 sm:contents">
                <p className="text-sm text-scaps-text-muted tabular-nums sm:col-start-1 sm:row-start-2">
                  Cantidad: {item.cantidad}
                </p>
                <p className="text-sm font-medium text-scaps-text tabular-nums sm:col-start-2 sm:row-span-2 sm:row-start-1">
                  <span className="sr-only">Subtotal: </span>
                  {formatPrice(item.subtotal)}
                </p>
              </div>
            </div>
          </li>
        ))}
      </ul>

      <dl className="mt-4">
        <div className="flex flex-wrap items-baseline justify-between gap-x-4">
          <dt className="text-base font-medium text-scaps-text">Total</dt>
          <dd className="min-w-0 text-2xl font-medium wrap-break-word text-scaps-text tabular-nums">{formatPrice(cart.total)}</dd>
        </div>
      </dl>
    </section>
  );
}

export function OrderItemsSkeleton() {
  return (
    <div className={sectionClassName}>
      <div className="flex h-lh items-center text-xs">
        <div className="h-2.5 w-32 rounded-full bg-scaps-placeholder" />
      </div>
      <div className="mt-3 divide-y divide-scaps-border-row border-y border-scaps-border-row">
        {Array.from({ length: 2 }, (_, i) => (
          <div key={i} className={rowClassName}>
            <div className={`${photoClassName} aspect-square rounded-scaps bg-scaps-placeholder`} />
            <div className="flex flex-1 flex-col">
              <div className="flex h-lh items-center text-base">
                <div className="h-3.5 w-2/3 rounded-full bg-scaps-placeholder" />
              </div>
              <div className="flex h-lh items-center text-sm">
                <div className="h-3 w-1/3 rounded-full bg-scaps-placeholder" />
              </div>
            </div>
          </div>
        ))}
      </div>
      <div className="mt-4 flex h-lh items-center text-2xl">
        <div className="h-5 w-full rounded-full bg-scaps-placeholder" />
      </div>
    </div>
  );
}
