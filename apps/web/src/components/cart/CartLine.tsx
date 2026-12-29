import { Link } from 'react-router';
import LineNotice from '@/components/ui/LineNotice';
import ProductImage from '@/components/product/ProductImage';
import QuantitySelector from './QuantitySelector';
import SoldOutBadge from '@/components/product/SoldOutBadge';
import { sentence } from '@/lib/api';
import { cartLineNameId, exceedsStock, isSoldOut } from '@/lib/cart/cart';
import { formatPrice } from '@/lib/format';
import type { CartItem } from '@/types/cart';

// Cada línea se acomoda al ancho de la lista (container queries), no al de la pantalla:
// desde lg la lista comparte la fila con el resumen y queda más angosta que en una tablet.
//   angosta (celular): la imagen y el nombre arriba; la cantidad, el subtotal y Quitar abajo, a todo el ancho
//   @md (448 px): la imagen al costado de todo
//   @3xl (768 px): una sola fila, con las columnas del encabezado
const lineClassName =
  'grid grid-cols-[4.5rem_minmax(0,1fr)] items-start gap-x-4 gap-y-3 px-4 py-4 @md:grid-cols-[5.5rem_minmax(0,1fr)] @md:px-6 @md:py-5 @3xl:grid-cols-[5.5rem_minmax(0,1fr)_auto] @3xl:gap-x-6';
const imageCellClassName = 'col-start-1 row-start-1 @md:row-span-2 @3xl:row-span-1';
// En una fila, el nombre y el precio quedan centrados con la foto.
const infoCellClassName = 'col-start-2 row-start-1 flex min-w-0 flex-col gap-1 @3xl:self-center';
// En una fila, el selector (44 px) queda centrado con la foto (88). Un margen fijo y no
// self-center: cuando aparece el aviso de tope debajo del selector, la fila no se mueve.
// Apilada, el subtotal y Quitar van a la derecha del selector; si no entran al lado (letra agrandada), pasan abajo.
const controlsCellClassName =
  'col-span-2 flex flex-wrap items-start justify-between gap-x-4 gap-y-1 @md:col-span-1 @md:col-start-2 @3xl:col-start-3 @3xl:row-start-1 @3xl:mt-5.5 @3xl:grid @3xl:grid-cols-[9rem_7rem_5rem] @3xl:gap-x-6';
// Apilados, el subtotal (24 px) y Quitar (20) miden juntos lo que el selector: el bloque queda alineado con él.
// contents: en una fila, cada uno ocupa su columna.
const amountCellClassName = 'ml-auto flex flex-col items-end @3xl:contents';

// El área táctil la da el ::after y crece a los costados y hacia abajo, hasta el borde de la línea: hacia arriba pisaría el subtotal.
const removeButtonClassName =
  'relative cursor-pointer text-sm font-medium whitespace-nowrap text-scaps-text-secondary underline underline-offset-4 hover:text-scaps-text after:absolute after:-inset-x-2 after:top-0 after:-bottom-4 @3xl:after:-inset-y-3 aria-disabled:cursor-not-allowed aria-disabled:text-scaps-text-annotation aria-disabled:no-underline';

type Props = {
  item: CartItem;
  /** La cantidad elegida, mientras el backend no la confirma. */
  draft: number | undefined;
  removing: boolean;
  failure: string | null;
  onQuantityChange: (quantity: number) => void;
  onRemove: () => void;
};

/** Una línea del carrito: el producto, la cantidad, el subtotal y Quitar. */
export default function CartLine({ item, draft, removing, failure, onQuantityChange, onRemove }: Props) {
  const { producto } = item;
  const soldOut = isSoldOut(item);
  const overStock = !soldOut && exceedsStock(item);
  // Mientras viaja el cambio, el selector ya muestra lo pedido; el subtotal espera al backend.
  const quantity = draft ?? item.cantidad;
  const syncing = draft !== undefined;
  const productPath = `/producto/${producto.slug}`;
  // El stock nunca se muestra: el aviso es cualitativo, y dice qué hacer para poder finalizar.
  const stockNotice = soldOut
    ? 'Se quedó sin stock. Quitalo para continuar.'
    : overStock
      ? 'No hay unidades suficientes de este producto, ajustá la cantidad.'
      : null;

  return (
    <li
      aria-busy={syncing || removing}
      className={`${lineClassName} transition-opacity duration-200 motion-reduce:transition-none ${removing ? 'opacity-50' : ''}`}
    >
      {/* Fuera del Tab y de los lectores de pantalla: el nombre ya es el enlace a la ficha. */}
      <Link
        to={productPath}
        tabIndex={-1}
        aria-hidden="true"
        className={`${imageCellClassName} block ${soldOut ? '[&_img]:opacity-70' : ''}`}
      >
        <ProductImage image={producto.imagen_principal} aspect="square" decorative />
      </Link>

      <div className={infoCellClassName}>
        {/* El anillo de foco lo dibuja el h3: al del enlace lo recortaría el line-clamp. */}
        {/* Tres renglones en la línea angosta, como la card del catálogo: con dos, nombres distintos quedan cortados igual. */}
        <h3 className="line-clamp-3 w-fit max-w-full font-display text-cart-line wrap-break-word text-scaps-text has-[a:focus-visible]:outline-2 has-[a:focus-visible]:outline-offset-2 has-[a:focus-visible]:outline-scaps-text @md:line-clamp-2">
          <Link
            id={cartLineNameId(item.id)}
            to={productPath}
            className="decoration-1 underline-offset-4 outline-none hover:underline"
          >
            {producto.nombre}
          </Link>
        </h3>
        <p className="text-sm wrap-break-word text-scaps-text-muted tabular-nums">
          <span className="sr-only">Precio unitario: </span>
          {formatPrice(producto.precio)}
          <span aria-hidden="true"> c/u</span>
        </p>
        {stockNotice && (
          <div className="mt-1 hidden @md:block">
            <LineNotice>{stockNotice}</LineNotice>
          </div>
        )}
      </div>

      {/* En la línea angosta el aviso va a todo el ancho: al lado de la foto ocuparía cuatro renglones. */}
      {stockNotice && (
        <div className="col-span-full @md:hidden">
          <LineNotice>{stockNotice}</LineNotice>
        </div>
      )}

      <div className={controlsCellClassName}>
        <div>
          {soldOut ? (
            // Sin selector: solo se puede quitar.
            <div className="flex h-11 items-center">
              <SoldOutBadge />
            </div>
          ) : (
            // Por encima del tope (el admin bajó el stock), el componente deshabilita el +
            // y el − baja directo al máximo.
            <QuantitySelector
              value={quantity}
              max={producto.stock}
              onChange={onQuantityChange}
              disabled={removing}
              label={`Cantidad de ${producto.nombre}`}
            />
          )}
        </div>

        <div className={amountCellClassName}>
          {/* active: no cambia nada a la vista, pero hace que el monto reciba sus propios toques. */}
          {/* Sin eso, Chrome en el celular le pasa a Quitar el toque que cae cerca. */}
          <p
            className={`text-lg/6 font-medium whitespace-nowrap text-scaps-text tabular-nums transition-opacity duration-200 motion-reduce:transition-none active:text-scaps-text @3xl:flex @3xl:h-11 @3xl:items-center @3xl:justify-end ${syncing ? 'opacity-50' : ''}`}
          >
            <span className="sr-only">Subtotal: </span>
            {formatPrice(item.subtotal)}
          </p>

          {/* Pegado al subtotal cuando van apilados; en una fila, su propia columna. */}
          {/* text-sm: el renglón mide lo que el botón (20 px), no los 24 de la letra heredada. */}
          <div className="text-sm @3xl:flex @3xl:h-11 @3xl:items-center @3xl:justify-self-end">
            {/* aria-disabled y no disabled, como SubmitButton: el botón conserva el foco mientras quita. */}
            <button
              type="button"
              aria-disabled={removing}
              onClick={() => {
                if (!removing) onRemove();
              }}
              className={`${removeButtonClassName} ${removing ? 'cursor-progress!' : ''}`}
            >
              {removing ? 'Quitando…' : 'Quitar'}
              <span className="sr-only"> {producto.nombre} del carrito</span>
            </button>
          </div>
        </div>
      </div>

      {failure && (
        <div className="col-span-full">
          <LineNotice alert>{sentence(failure)}</LineNotice>
        </div>
      )}
    </li>
  );
}

export function CartLineSkeleton() {
  return (
    <li className={lineClassName}>
      <div className={`${imageCellClassName} aspect-square rounded-scaps bg-scaps-placeholder`} />
      {/* Con las clases de letra del nombre y del precio + h-lh, cada barra mide su renglón. */}
      <div className={infoCellClassName}>
        <div className="flex h-lh items-center text-cart-line">
          <div className="h-4 w-3/4 rounded-full bg-scaps-placeholder" />
        </div>
        <div className="flex h-lh items-center text-sm">
          <div className="h-3 w-1/3 rounded-full bg-scaps-placeholder" />
        </div>
      </div>
      <div className={controlsCellClassName}>
        <div className="h-11 w-36 rounded-scaps bg-scaps-placeholder" />
        <div className={amountCellClassName}>
          <div className="flex h-6 items-center justify-end @3xl:h-11">
            <div className="h-3.5 w-20 rounded-full bg-scaps-placeholder" />
          </div>
          <div className="flex h-5 items-center @3xl:h-11 @3xl:justify-self-end">
            <div className="h-3 w-10 rounded-full bg-scaps-placeholder" />
          </div>
        </div>
      </div>
    </li>
  );
}
