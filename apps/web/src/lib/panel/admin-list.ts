// Lo que muestra el listado del panel: pestaña, búsqueda, orden y página. Viaja en la URL, como los
// filtros del catálogo: recargar, Atrás o volver de una edición dejan la misma vista.
import {DEFAULT_SORT, SEARCH_MAX_LENGTH, isSort, type CatalogSort} from '@/lib/catalog/catalog-filters';
import { LOW_STOCK_THRESHOLD } from '@/lib/catalog/low-stock';

const PANEL_PATH = '/admin';
const PAGE_SIZE = 24;
// Tope de la API: pasarlo es un 400.
const MAX_PAGE = 10_000;

export const LIST_TABS = [
  { value: 'todos', label: 'Todos' },
  { value: 'reponer', label: 'Para reponer' },
  { value: 'baja', label: 'De baja' },
] as const;

export type ListTab = (typeof LIST_TABS)[number]['value'];

export interface AdminList {
  tab: ListTab;
  q: string;
  sort: CatalogSort;
  page: number;
}

// Para reponer: a la venta y con pocas unidades o ninguna.
const TAB_QUERY: Record<ListTab, Record<string, string>> = {
  todos: {},
  reponer: { activo: 'true', stock_max: String(LOW_STOCK_THRESHOLD) },
  baja: { activo: 'false' },
};

function readPage(value: string | null): number {
  const page = Number(value);
  return Number.isInteger(page) && page >= 1 && page <= MAX_PAGE ? page : 1;
}

/** Lo que no es válido se ignora: una URL editada a mano no puede terminar en un 400. */
export function parseAdminList(params: URLSearchParams): AdminList {
  const tab = params.get('vista');
  const q = (params.get('q') ?? '').trim();
  const sort = params.get('sort');

  return {
    tab: LIST_TABS.find(({ value }) => value === tab)?.value ?? 'todos',
    q: q.length <= SEARCH_MAX_LENGTH ? q : '',
    sort: isSort(sort) ? sort : DEFAULT_SORT,
    page: readPage(params.get('page')),
  };
}

function pathWith(search: string): string {
  return search === '' ? PANEL_PATH : `${PANEL_PATH}?${search}`;
}

/** La dirección del listado con esa vista. */
export function adminListHref({ tab, q, sort, page }: AdminList): string {
  const params = new URLSearchParams();
  if (tab !== 'todos') params.set('vista', tab);
  if (q) params.set('q', q);
  if (sort !== DEFAULT_SORT) params.set('sort', sort);
  if (page > 1) params.set('page', String(page));
  return pathWith(params.toString());
}

export function listApiPath({ tab, q, sort, page }: AdminList): string {
  const params = new URLSearchParams(TAB_QUERY[tab]);
  if (q) params.set('q', q);
  if (sort !== DEFAULT_SORT) params.set('sort', sort);
  params.set('limit', String(PAGE_SIZE));
  if (page > 1) params.set('page', String(page));
  return `/admin/products?${params.toString()}`;
}

/** Cuántos hay en una pestaña, sin contar la búsqueda: alcanza con el total de una página de uno. */
export function countApiPath(tab: ListTab): string {
  return `/admin/products?${new URLSearchParams({ ...TAB_QUERY[tab], limit: '1' }).toString()}`;
}

// La edición y el alta vuelven al listado como estaba: su búsqueda viaja en el `state` del enlace.
export function adminListState(search: string): { adminSearch: string } {
  return { adminSearch: search.replace(/^\?/, '') };
}

/** La dirección que guardó `adminListState`, o el listado entero si no vino ninguna. */
export function adminListPath(state: unknown): string {
  if (typeof state === 'object' && state !== null && 'adminSearch' in state) {
    const { adminSearch } = state;
    if (typeof adminSearch === 'string') return pathWith(adminSearch);
  }

  return PANEL_PATH;
}

// Lo último que se abrió para editar. En memoria y no en el `state`: al volver con Atrás, el
// navegador trae el de antes de entrar.
let editedId: string | null = null;

export function rememberEdited(id: string): void {
  editedId = id;
}

/** Se lee una sola vez: es para la vuelta, no para la próxima visita. */
export function takeEdited(): string | null {
  const id = editedId;
  editedId = null;
  return id;
}

// Los comparten la pantalla y el hook que lleva el foco (useRowFocus).
export const LIST_TITLE_ID = 'panel-title';

export function rowLinkId(id: string): string {
  return `panel-row-${id}`;
}
