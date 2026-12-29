import type { ReactNode } from 'react';
import { Link } from 'react-router';
import PencilIcon from '@/components/icons/PencilIcon';
import FeatureBadge from '@/components/panel/FeatureBadge';
import ProductMenu, { type ProductAction } from '@/components/panel/ProductMenu';
import StockLabel from '@/components/panel/StockLabel';
import ProductImage from '@/components/product/ProductImage';
import { menuItemClassName } from '@/components/ui/PopoverMenu';
import { formatPrice } from '@/lib/format';
import { adminListState, rowLinkId } from '@/lib/panel/admin-list';
import { coverImage } from '@/lib/panel/product-images';
import type { ProductDetail } from '@/types/product';

// Desde md, una tabla; antes, los mismos renglones con el precio y el stock debajo del nombre.
// Cada fila es su propia grilla: con anchos fijos, las columnas coinciden entre sí y con el encabezado.
export const columnsClassName =
  'md:grid-cols-[2.75rem_minmax(0,1fr)_6rem_6.5rem_5.5rem_6rem] xl:grid-cols-[2.75rem_minmax(0,1fr)_8rem_9rem_9rem_7rem]';
const rowClassName = `grid grid-cols-[3.25rem_minmax(0,1fr)_auto] items-center gap-x-3 px-3 py-3 md:min-h-16 md:gap-x-4 md:px-4 md:py-2 lg:gap-x-6 lg:px-5 ${columnsClassName}`;

// Más aire que entre las otras columnas: el stock termina a su derecha y este empieza a su izquierda.
export const statusClassName = 'pl-3 xl:pl-8';

type Props = {
  product: ProductDetail;
  /** La búsqueda de la URL: la edición vuelve con ella. */
  search: string;
  onAction: (action: ProductAction) => void;
};

/** Un dato del renglón del celular, con su punto adelante: el que abre el renglón queda recortado. */
function RowDetail({ children }: { children: ReactNode }) {
  return (
    <span className="flex items-center whitespace-nowrap">
      <span aria-hidden="true" className="w-4 text-center">
        ·
      </span>
      {children}
    </span>
  );
}

/** Un producto del listado del panel. */
export default function ProductRow({ product, search, onAction }: Props) {
  const { nombre, slug, activo } = product;
  const image = coverImage(product);
  const editPath = `/admin/productos/${product.id}`;
  const price = formatPrice(product.precio);
  // Dado de baja se apaga la foto; el texto pasa a gris, que se lee igual.
  const textClassName = activo ? 'text-scaps-text' : 'text-scaps-text-muted';
  const detailClassName = activo ? 'text-scaps-text-secondary' : 'text-scaps-text-muted';

  return (
    // relative: el enlace de Editar cubre toda la fila.
    <li
      className={`relative border-t border-scaps-border-row transition-colors first:border-t-0 last:rounded-b-scaps-inner hover:bg-scaps-card-highlight active:bg-scaps-card-highlight has-[:popover-open]:bg-scaps-card-highlight max-md:first:rounded-t-scaps-inner ${rowClassName}`}
    >
      <div className={activo ? '' : 'opacity-50'}>
        {image ? (
          <ProductImage image={image} aspect="square" decorative />
        ) : (
          <span className="block aspect-square rounded-scaps bg-scaps-placeholder" />
        )}
      </div>

      <div className="flex min-w-0 flex-col">
        <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
          <h2 className={`line-clamp-2 min-w-0 text-[0.9375rem] leading-5 font-medium wrap-break-word ${textClassName}`}>
            {nombre}
          </h2>
          {product.destacado && <FeatureBadge className="mb-0.5">Destacado</FeatureBadge>}
        </div>
        <p className="truncate text-xs leading-4.5 text-scaps-text-muted">{slug}</p>
        <div className="mt-0.5 overflow-hidden md:hidden">
          <p className={`-ml-4 flex flex-wrap text-sm leading-5 tabular-nums ${detailClassName}`}>
            <RowDetail>{price}</RowDetail>
            <RowDetail>
              <StockLabel product={product} named />
            </RowDetail>
            {!activo && <RowDetail>De baja</RowDetail>}
          </p>
        </div>
      </div>

      <p className={`hidden justify-self-end text-sm whitespace-nowrap tabular-nums md:block ${textClassName}`}>{price}</p>

      <button
        type="button"
        title="Cambiar stock"
        onClick={() => onAction('stock')}
        // El margen negativo deja el número a ras del encabezado, con aire para el borde.
        className={`z-1 -mr-2.75 hidden h-11 items-center justify-self-end rounded-scaps border border-transparent px-2.5 text-sm tabular-nums transition-colors hover:border-scaps-edit/70 md:flex ${detailClassName}`}
      >
        <span className="sr-only">Cambiar stock de {nombre}: </span>
        <StockLabel product={product} />
      </button>

      <p className={`hidden text-sm md:block ${statusClassName} ${detailClassName}`}>{activo ? 'A la venta' : 'De baja'}</p>

      <div className="flex items-center justify-end gap-1">
        <Link
          id={rowLinkId(product.id)}
          to={editPath}
          state={adminListState(search)}
          className="text-sm font-medium text-scaps-edit outline-none after:absolute after:inset-0 after:rounded-scaps focus-visible:after:outline-2 focus-visible:after:-outline-offset-2 focus-visible:after:outline-scaps-text"
        >
          <span className="max-md:sr-only">Editar</span>
          <span className="sr-only">
            {' '}
            {nombre}, {slug}
          </span>
        </Link>
        <ProductMenu product={product} onAction={onAction} className="z-1 -mr-2">
          {/* En el celular la palabra Editar no está en la fila. */}
          <li className="md:hidden">
            <Link to={editPath} state={adminListState(search)} className={menuItemClassName}>
              <PencilIcon className="size-4 shrink-0 text-scaps-edit" />
              Editar
            </Link>
          </li>
        </ProductMenu>
      </div>
    </li>
  );
}

export function ProductRowSkeleton() {
  return (
    <li className={`border-t border-scaps-border-row first:border-t-0 ${rowClassName}`}>
      <div className="aspect-square rounded-scaps bg-scaps-placeholder" />
      <div className="flex flex-col gap-2">
        <div className="h-3.5 w-2/3 max-w-48 rounded-full bg-scaps-placeholder" />
        <div className="h-2.5 w-1/2 max-w-32 rounded-full bg-scaps-placeholder" />
        <div className="h-3 w-3/5 max-w-40 rounded-full bg-scaps-placeholder md:hidden" />
      </div>
      <div className="hidden h-3 w-16 justify-self-end rounded-full bg-scaps-placeholder md:block" />
      <div className="hidden h-3 w-8 justify-self-end rounded-full bg-scaps-placeholder md:block" />
      <div className={`hidden md:block ${statusClassName}`}>
        <div className="h-3 w-16 rounded-full bg-scaps-placeholder" />
      </div>
    </li>
  );
}
