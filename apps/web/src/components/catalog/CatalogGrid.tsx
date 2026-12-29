import CatalogCard, { CatalogCardSkeleton } from './CatalogCard';
import { buttonClassName } from '@/components/ui/button';
import Spinner from '@/components/ui/Spinner';
import type { LoadMore } from '@/hooks/catalog/useLoadMore';
import { focusField } from '@/lib/forms';
import type { ProductCard } from '@/types/product';

const SKELETON_COUNT = 12;
// La primera fila en escritorio: sus fotos se piden enseguida.
const PRIORITY_COUNT = 4;

const FOOTER_ID = 'catalog-footer';
const LOAD_MORE_ID = 'catalog-load-more';

const gridClassName =
  'mt-6 grid grid-cols-2 gap-3 sm:grid-cols-3 md:gap-6 lg:mt-4 lg:grid-cols-4';

type Props = {
  products: ProductCard[];
  /** Son los resultados anteriores: los nuevos están en camino. */
  busy: boolean;
  linkState: unknown;
  /** La página que sigue; null si no quedan más. */
  nextPage: number | null;
  more: LoadMore;
  /** Cuántos se ven, y de cuántos. */
  footer: string;
};

/** Las cards del catálogo, con Cargar más y el total al pie. */
export default function CatalogGrid({ products, busy, linkState, nextPage, more, footer }: Props) {
  async function loadNext(page: number) {
    const loaded = await more.loadMore(page);
    // Era la última tanda: el botón desaparece y el foco va al pie, en vez de perderse.
    if (loaded && loaded.page >= loaded.total_pages && document.activeElement?.id === LOAD_MORE_ID) {
      focusField(FOOTER_ID);
    }
  }

  return (
    // delay-150: una respuesta rápida no llega a atenuar la grilla.
    <div
      aria-busy={busy}
      className={`transition-opacity duration-200 motion-reduce:transition-none ${busy ? 'opacity-60 delay-150' : ''}`}
    >
      <ul className={gridClassName}>
        {products.map((product, i) => (
          // flex: estira la card al alto de la fila.
          <li key={product.id} className="flex">
            <CatalogCard product={product} action="add" priority={i < PRIORITY_COUNT} linkState={linkState} />
          </li>
        ))}
      </ul>
      {/* Mientras llega otra búsqueda no: la lista de abajo ya no es la que se mira. */}
      {nextPage !== null && !busy && (
        <div className="mt-8 flex flex-col items-center gap-3">
          {more.error && (
            <p role="alert" className="text-center text-sm text-scaps-text-secondary">
              No pudimos cargar más productos. {more.error.message}
            </p>
          )}
          {/* aria-disabled y no disabled: un botón deshabilitado suelta el foco. */}
          <button
            id={LOAD_MORE_ID}
            type="button"
            aria-disabled={more.loading}
            onClick={() => void loadNext(nextPage)}
            className={`${buttonClassName('primary')} w-full gap-2 md:w-auto ${more.loading ? 'cursor-progress' : ''}`}
          >
            {more.loading && <Spinner />}
            {more.loading ? 'Cargando…' : 'Cargar más'}
          </button>
        </div>
      )}
      {/* tabIndex -1: recibe el foco cuando Cargar más trae la última tanda y desaparece. */}
      <p id={FOOTER_ID} tabIndex={-1} className="mt-8 text-center text-sm text-scaps-text-muted">
        {footer}
      </p>
    </div>
  );
}

export function CatalogGridSkeleton() {
  return (
    <ul
      aria-hidden="true"
      className={`${gridClassName} motion-safe:animate-pulse`}
    >
      {Array.from({ length: SKELETON_COUNT }, (_, i) => (
        <li key={i} className="flex">
          <CatalogCardSkeleton />
        </li>
      ))}
    </ul>
  );
}
