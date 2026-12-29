import { useSearchParams } from 'react-router';
import { buttonClassName } from '@/components/ui/button';
import CatalogGrid, { CatalogGridSkeleton } from '@/components/catalog/CatalogGrid';
import CatalogToolbar from '@/components/catalog/CatalogToolbar';
import CubeIcon from '@/components/icons/CubeIcon';
import { useApiQuery } from '@/hooks/useApi';
import { useCartRefresh } from '@/hooks/cart/useCartRefresh';
import { mergePages, useLoadMore } from '@/hooks/catalog/useLoadMore';
import { usePageTitle } from '@/hooks/usePageTitle';
import {countPanelFilters, hasActiveFilters, parseCatalogFilters, toApiPath, toSearchParams, withoutFilters, type CatalogFilters} from '@/lib/catalog/catalog-filters';
import { catalogState } from '@/lib/catalog/catalog-return';
import { productCount } from '@/lib/format';
import { focusField } from '@/lib/forms';
import type { Paginated } from '@/types/pagination';
import type { ProductCard } from '@/types/product';

// Divisibles por 4, 3 y 2: la última fila queda completa en todos los anchos.
const PAGE_SIZE = 24;

const SUMMARY_ID = 'catalog-summary';

function footerText(shown: number, total: number, filtered: boolean) {
  const count = `${shown} de ${productCount(total)}`;
  return shown < total
    ? `Mostrando ${count}`
    : `${filtered ? 'Fin de los resultados' : 'Fin del catálogo'} · ${count}`;
}

export default function Catalogo() {
  // Lo aplicado vive en la URL: Atrás desde una ficha y recargar lo conservan.
  const [searchParams, setSearchParams] = useSearchParams();
  const filters = parseCatalogFilters(searchParams);
  // keep: al volver de una ficha la grilla está al instante y el navegador restaura el scroll.
  const { data, error, loading, previousData, reload } = useApiQuery<Paginated<ProductCard>>(toApiPath(filters, PAGE_SIZE), { keep: true });
  const more = useLoadMore(filters, PAGE_SIZE);
  const filtered = hasActiveFilters(filters);
  // Mientras llega otra búsqueda se sigue viendo la anterior, en vez de vaciar la pantalla.
  const shown = data ?? (loading ? previousData : null);
  // Las tandas de Cargar más solo se suman a la primera de su misma búsqueda.
  const products = data ? mergePages(data.data, more.items) : (shown?.data ?? []);
  const meta = (data && more.meta) ?? shown?.meta ?? null;
  const total = meta?.total ?? 0;
  const nextPage = meta !== null && meta.page < meta.total_pages ? meta.page + 1 : null;
  const footer = footerText(products.length, total, filtered);
  const noResults = data !== null && data.data.length === 0;
  const onlySearch = filters.q !== '' && countPanelFilters(filters) === 0;
  const search = toSearchParams(filters).toString();
  // Los botones de las cards dicen qué hay en el carrito: pudo cambiar en otra pestaña.
  useCartRefresh();

  // Lo que oye un lector de pantalla: pasa por "Cargando" y siempre termina en un resultado.
  const status = loading
    ? 'Cargando productos…'
    : more.loading
      ? 'Cargando más productos…'
      : more.items.length > 0
        ? footer
        : noResults
          ? filtered
            ? 'Sin resultados'
            : 'Todavía no hay productos'
          : data
            ? productCount(total)
            : '';

  usePageTitle(filters.q ? `“${filters.q}” en el catálogo` : 'Catálogo');

  function applyFilters(next: CatalogFilters, { replace = false } = {}) {
    const nextSearch = toSearchParams(next).toString();
    // Sin cambios no se navega: no suma una entrada repetida al historial.
    if (nextSearch !== search) setSearchParams(nextSearch, { replace });
  }

  function focusSummary() {
    focusField(SUMMARY_ID);
  }

  function clearFilters() {
    applyFilters(withoutFilters(filters));
    // Quien lo tocó desaparece: el foco va al total en vez de perderse.
    // No al buscador, que en el celular abriría el teclado.
    focusSummary();
  }

  return (
    <main data-stable-scrollbar className="flex flex-1 flex-col bg-scaps-canvas px-6 py-8 lg:px-12 lg:pb-12">
      {/* El padding queda afuera: el contenido se centra con el mismo tope que la barra y el pie. */}
      <div className="mx-auto flex w-full max-w-page flex-1 flex-col">
        <CatalogToolbar filters={filters} onApply={applyFilters} onClear={clearFilters} onFocusResults={focusSummary}>
          <div className="shrink-0">
            {/* mb en em: la "g" baja de la caja del título, y el aire crece con el tamaño de la letra. */}
            <h1 className="mb-[0.25em] font-display text-title text-scaps-text">
              Catálogo
            </h1>
            {/* min-h-5: reserva el renglón del total para que la grilla no salte al cargar. */}
            {/* tabIndex -1: recibe el foco al limpiar los filtros. */}
            <p id={SUMMARY_ID} tabIndex={-1} className="min-h-5 text-sm text-scaps-text-muted">
              {total > 0 ? productCount(total) : noResults && filtered && 'Sin resultados'}
              {/* Todos los productos tienen modelo 3D: se dice una vez acá, no en cada card. */}
              {total > 0 && (
                <>
                  {' · '}
                  <span className="font-medium whitespace-nowrap text-scaps-text">
                    <CubeIcon className="mr-1 inline-block h-3.5 w-3.5 align-[-2px]" />
                    {total === 1 ? 'Miralo en 3D' : 'Elegí uno y miralo en 3D'}
                  </span>
                </>
              )}
            </p>
          </div>
        </CatalogToolbar>

        {products.length > 0 ? (
          <CatalogGrid
            products={products}
            busy={data === null}
            linkState={catalogState(search)}
            nextPage={nextPage}
            more={more}
            footer={footer}
          />
        ) : loading ? (
          <CatalogGridSkeleton />
        ) : error || !data ? (
          <div className="flex flex-1 flex-col items-center justify-center gap-4 text-center">
            <p role="alert" className="text-sm text-scaps-text-secondary">
              {error?.message ?? 'No se pudo cargar el catálogo.'}
            </p>
            {/* El botón desaparece al reintentar: el foco va al total. */}
            <button
              type="button"
              onClick={() => {
                reload();
                focusSummary();
              }}
              className={buttonClassName('primary')}
            >
              Reintentar
            </button>
          </div>
        ) : filtered ? (
          <div className="flex flex-1 flex-col items-center justify-center gap-4 py-12 text-center">
            <p className="max-w-md text-sm wrap-break-word text-scaps-text-secondary">
              {onlySearch
                ? `No encontramos productos para “${filters.q}”`
                : 'No encontramos productos con esos filtros'}
            </p>
            <button type="button" onClick={clearFilters} className={buttonClassName('primary')}>
              {onlySearch ? 'Ver todo el catálogo' : 'Limpiar filtros'}
            </button>
          </div>
        ) : (
          <p className="flex flex-1 items-center justify-center text-center text-sm text-scaps-text-secondary">
            Todavía no hay productos
          </p>
        )}

        {/* Siempre montado: un lector de pantalla anuncia cada carga y su resultado. */}
        <p role="status" className="sr-only">
          {status}
        </p>
      </div>
    </main>
  );
}
