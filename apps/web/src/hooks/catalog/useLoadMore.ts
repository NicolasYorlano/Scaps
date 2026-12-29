import { useLayoutEffect, useRef, useState } from 'react';
import { api, toApiError, type ApiError } from '@/lib/api';
import { toApiPath, type CatalogFilters } from '@/lib/catalog/catalog-filters';
import type { Paginated } from '@/types/pagination';
import type { ProductCard } from '@/types/product';

type Meta = Paginated<ProductCard>['meta'];

// Las tandas que suma Cargar más, después de la primera. `session` cambia con
// la búsqueda: lo que llegue de una sesión anterior se descarta.
type More = {
  base: string;
  session: number;
  items: ProductCard[];
  meta: Meta | null;
  loading: boolean;
  error: ApiError | null;
};

function emptyMore(base: string, session: number): More {
  return { base, session, items: [], meta: null, loading: false, error: null };
}

/**
 * Cargar más: pide la página siguiente y la suma a la lista. Si cambia la
 * búsqueda, un filtro o el orden, lo cargado se descarta y la lista vuelve a
 * la primera tanda.
 */
export function useLoadMore(filters: CatalogFilters, pageSize: number) {
  const firstPath = toApiPath(filters, pageSize);
  const [state, setState] = useState<More>(() => emptyMore(firstPath, 0));
  // Dos clics seguidos no piden dos veces la misma página.
  const inFlight = useRef<number | null>(null);

  // Otra búsqueda: se vuelve a la primera tanda, también al regresar a una anterior con Atrás.
  let current = state;
  if (state.base !== firstPath) {
    current = emptyMore(firstPath, state.session + 1);
    setState(current);
  }

  // La sesión que está en pantalla: un pedido que vuelve la compara con la suya.
  const liveSession = useRef(current.session);
  useLayoutEffect(() => {
    liveSession.current = current.session;
  }, [current.session]);

  async function loadMore(page: number): Promise<Meta | null> {
    const { session } = current;
    if (inFlight.current === session) return null;
    inFlight.current = session;
    setState((prev) => (prev.session === session ? { ...prev, loading: true, error: null } : prev));

    try {
      const next = await api.get<Paginated<ProductCard>>(toApiPath(filters, pageSize, page));
      setState((prev) =>
        prev.session === session
          ? { ...prev, items: [...prev.items, ...next.data], meta: next.meta, loading: false }
          : prev,
      );
      // Si la búsqueda cambió, la tanda se descartó: no hay nada que informar.
      return liveSession.current === session ? next.meta : null;
    } catch (e) {
      const error = toApiError(e);
      setState((prev) => (prev.session === session ? { ...prev, loading: false, error } : prev));
      return null;
    } finally {
      if (inFlight.current === session) inFlight.current = null;
    }
  }

  return { ...current, loadMore };
}

export type LoadMore = ReturnType<typeof useLoadMore>;

/** Las tandas pegadas, sin repetidos: si entra un producto entre una y otra, el último de la anterior se corre a la siguiente. */
export function mergePages(first: ProductCard[], more: ProductCard[]): ProductCard[] {
  if (more.length === 0) return first;
  const seen = new Set(first.map((product) => product.id));
  const added = more.filter((product) => {
    if (seen.has(product.id)) return false;
    seen.add(product.id);
    return true;
  });
  return [...first, ...added];
}
