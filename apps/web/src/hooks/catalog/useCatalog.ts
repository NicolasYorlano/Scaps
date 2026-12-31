import { useRef, useState } from 'react';
import { useInfiniteQuery } from '@tanstack/react-query';
import { api } from '@/lib/api';
import { toApiPath, toSearchParams, type CatalogFilters } from '@/lib/catalog/catalog-filters';
import { queryClient } from '@/lib/query-client';
import type { Paginated } from '@/types/pagination';
import type { ProductCard } from '@/types/product';

type ProductPage = Paginated<ProductCard>;

/** Las tandas pegadas, sin repetidos: si entra un producto entre una y otra, el último de la anterior se corre a la siguiente. */
function mergePages(pages: ProductPage[]): ProductCard[] {
  const seen = new Set<string>();
  return pages
    .flatMap((page) => page.data)
    .filter((product) => {
      if (seen.has(product.id)) return false;
      seen.add(product.id);
      return true;
    });
}

/**
 * Los productos de una búsqueda, de a tandas: la primera, y una más con cada
 * Cargar más. Cada búsqueda recuerda las suyas mientras dure la pestaña: al
 * volver de una ficha están todas al instante, así el navegador restaura el
 * scroll, y se vuelven a pedir por detrás.
 */
export function useCatalog(filters: CatalogFilters, pageSize: number) {
  const search = toSearchParams(filters).toString();
  const queryKey = ['catalog', search, pageSize];
  const { data, error: failure, hasNextPage, fetchNextPage, isFetchingNextPage, isFetchNextPageError } = useInfiniteQuery({
    queryKey,
    queryFn: ({ pageParam }) => api.get<ProductPage>(toApiPath(filters, pageSize, pageParam)),
    initialPageParam: 1,
    getNextPageParam: ({ meta }) => (meta.page < meta.total_pages ? meta.page + 1 : null),
    gcTime: Infinity,
  });

  const pages = data?.pages ?? null;
  // Con algo para mostrar, un fallo al volver a pedirlo no tapa la pantalla.
  const error = pages ? null : failure;
  const loading = pages === null && error === null;

  // Mientras llega otra búsqueda se sigue viendo la anterior, en vez de vaciar la pantalla. Después de un error, no.
  const [previousPages, setPreviousPages] = useState<ProductPage[] | null>(null);
  if (!loading && pages !== previousPages) setPreviousPages(pages);
  const shown = pages ?? previousPages;

  // Al volver, isFetchingNextPage dice que sí por un instante si lo último fue sumar una tanda: solo vale con un pedido en curso.
  const loadingMore = isFetchingNextPage && queryClient.isFetching({ queryKey, exact: true }) > 0;
  // El candado del doble clic: la búsqueda que tiene una tanda en camino. loadingMore tarda un
  // render en verse, y dos clics juntos la pedirían dos veces.
  const inFlight = useRef<string | null>(null);

  /** Suma la tanda que sigue. Devuelve si era la última. */
  async function loadMore(): Promise<boolean> {
    if (loadingMore || inFlight.current === search) return false;
    inFlight.current = search;
    // Si falla no lanza: queda en more.error.
    const result = await fetchNextPage();
    if (inFlight.current === search) inFlight.current = null;
    return result.isSuccess && !result.hasNextPage;
  }

  return {
    products: shown ? mergePages(shown) : [],
    /** Cuántos hay en total, según la última tanda que llegó. */
    total: shown?.at(-1)?.meta.total ?? 0,
    loading,
    error,
    more: {
      available: hasNextPage,
      loading: loadingMore,
      error: isFetchNextPageError && !isFetchingNextPage ? failure : null,
      load: loadMore,
    },
    /** Empieza de cero: vacía la pantalla y vuelve a pedir. */
    reload: () => void queryClient.resetQueries({ queryKey, exact: true }),
  };
}

export type LoadMore = ReturnType<typeof useCatalog>['more'];
