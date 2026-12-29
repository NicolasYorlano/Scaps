import ProductRow, { columnsClassName, ProductRowSkeleton, statusClassName } from './ProductRow';
import type { ProductAction } from '@/components/panel/ProductMenu';
import { LIST_TITLE_ID } from '@/lib/panel/admin-list';
import type { ProductDetail } from '@/types/product';

const SKELETON_COUNT = 8;

export const tableClassName = 'rounded-scaps border border-scaps-border bg-scaps-card';
const headerClassName = `hidden rounded-t-scaps-inner border-b border-scaps-border-row bg-scaps-card-highlight px-4 py-2.5 text-xs font-medium tracking-wider text-scaps-text-muted uppercase md:grid md:gap-x-4 lg:px-5 lg:gap-x-6 ${columnsClassName}`;

function TableHeader() {
  return (
    // Solo a la vista: cada dato ya se entiende en su fila.
    <div aria-hidden="true" className={headerClassName}>
      <span className="col-span-2">Producto</span>
      <span className="text-right">Precio</span>
      <span className="text-right">Stock</span>
      <span className={statusClassName}>Estado</span>
    </div>
  );
}

type Props = {
  rows: ProductDetail[];
  /** Son los de antes: los nuevos están en camino. */
  busy: boolean;
  /** La búsqueda de la URL: la edición vuelve con ella. */
  search: string;
  onAction: (action: ProductAction, product: ProductDetail) => void;
};

/** Los productos del panel: una tabla desde md y renglones en el celular. */
export default function ProductTable({ rows, busy, search, onAction }: Props) {
  return (
    <section
      aria-labelledby={LIST_TITLE_ID}
      aria-busy={busy}
      // Mientras llega lo nuevo, lo de antes se ve atenuado. Con demora: si tarda poco, no parpadea.
      className={`mt-4 transition-opacity ${tableClassName} ${busy ? 'opacity-60 delay-150' : ''}`}
    >
      <TableHeader />
      <ul>
        {rows.map((product) => (
          <ProductRow
            key={product.id}
            product={product}
            search={search}
            onAction={(action) => onAction(action, product)}
          />
        ))}
      </ul>
    </section>
  );
}

// Misma forma que el listado cargado: nada salta cuando llega.
export function ProductTableSkeleton() {
  return (
    <div aria-hidden="true" className={`mt-4 ${tableClassName}`}>
      <TableHeader />
      <ul className="motion-safe:animate-pulse">
        {Array.from({ length: SKELETON_COUNT }, (_, i) => (
          <ProductRowSkeleton key={i} />
        ))}
      </ul>
    </div>
  );
}
