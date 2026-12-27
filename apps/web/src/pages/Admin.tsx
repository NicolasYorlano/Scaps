import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router';
import AdminListToolbar from '../components/AdminListToolbar';
import LineNotice from '../components/LineNotice';
import { menuItemClassName } from '../components/PopoverMenu';
import PencilIcon from '../components/PencilIcon';
import ProductDialogs, { type ProductDialog } from '../components/ProductDialogs';
import ProductImage from '../components/ProductImage';
import ProductMenu, { type ProductAction } from '../components/ProductMenu';
import StockLabel from '../components/StockLabel';
import { useApiQuery } from '../hooks/useApi';
import { usePanelPage } from '../hooks/usePanelPage';
import { useTabReturn } from '../hooks/useTabReturn';
import {adminListHref, adminListState, countApiPath, listApiPath, parseAdminList, takeEdited, type AdminList, type ListTab} from '../lib/admin-list';
import { api, sentence, toApiError } from '../lib/api';
import { formatPrice } from '../lib/format-price';
import { focusField } from '../lib/forms';
import { LOW_STOCK_THRESHOLD } from '../lib/low-stock';
import { coverImage } from '../lib/product-images';
import { useToastStore } from '../stores/toast-store';
import type { Paginated } from '../types/pagination';
import type { ProductDetail } from '../types/product';

const TITLE_ID = 'panel-title';
const NEW_PRODUCT_PATH = '/admin/productos/nuevo';
const SKELETON_COUNT = 8;

const pageClassName = 'flex flex-1 flex-col bg-scaps-canvas px-6 py-6 md:py-7 lg:px-12';
// Centrada, con el mismo ancho que el carrito.
const contentClassName = 'mx-auto flex w-full max-w-311 flex-1 flex-col';

const buttonClassName =
  'flex h-11 items-center justify-center rounded-scaps border px-5 text-sm font-medium whitespace-nowrap transition-colors';
// Lleno: es lo principal de la pantalla. En verde, como todo lo que carga o cambia un producto.
const primaryButtonClassName = `${buttonClassName} border-scaps-edit bg-scaps-edit text-scaps-page hover:border-scaps-edit/85 hover:bg-scaps-edit/85`;
const secondaryButtonClassName = `${buttonClassName} border-scaps-border-input text-scaps-text-secondary hover:border-scaps-border-primary hover:bg-scaps-card-highlight hover:text-scaps-text-on-primary`;

// Desde md, una tabla; antes, los mismos renglones con el precio y el stock debajo del nombre.
// Cada fila es su propia grilla: con anchos fijos, las columnas coinciden entre sí y con el encabezado.
const columnsClassName =
  'md:grid-cols-[2.75rem_minmax(0,1fr)_6rem_6.5rem_5.5rem_6rem] xl:grid-cols-[2.75rem_minmax(0,1fr)_8rem_9rem_9rem_7rem]';
const tableClassName = 'rounded-scaps border border-scaps-border bg-scaps-card';
const headerClassName = `hidden rounded-t-[7px] border-b border-scaps-border-row bg-scaps-card-highlight px-4 py-2.5 text-xs font-medium tracking-wider text-scaps-text-muted uppercase md:grid md:gap-x-4 lg:px-5 lg:gap-x-6 ${columnsClassName}`;
const rowClassName = `grid grid-cols-[3.25rem_minmax(0,1fr)_auto] items-center gap-x-3 px-3 py-3 md:min-h-16 md:gap-x-4 md:px-4 md:py-2 lg:gap-x-6 lg:px-5 ${columnsClassName}`;

// Más aire que entre las otras columnas: el stock termina a su derecha y este empieza a su izquierda.
const statusClassName = 'pl-3 xl:pl-8';

const badgeClassName =
  'rounded-full border border-scaps-page/15 bg-scaps-feature px-2 py-0.5 text-[11px] leading-4 font-medium tracking-wider whitespace-nowrap text-scaps-page uppercase';

type ProductPage = Paginated<ProductDetail>;

function rowLinkId(id: string) {
  return `panel-row-${id}`;
}

type RowProps = {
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

function ProductRow({ product, search, onAction }: RowProps) {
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
      className={`relative border-t border-scaps-border-row transition-colors first:border-t-0 last:rounded-b-[7px] hover:bg-scaps-card-highlight active:bg-scaps-card-highlight has-[:popover-open]:bg-scaps-card-highlight max-md:first:rounded-t-[7px] ${rowClassName}`}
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
          {product.destacado && <span className={`mb-0.5 ${badgeClassName}`}>Destacado</span>}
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

// Misma forma que el listado cargado: nada salta cuando llega.
function ListSkeleton() {
  return (
    <div aria-hidden="true" className={`mt-4 ${tableClassName}`}>
      <TableHeader />
      <ul className="motion-safe:animate-pulse">
        {Array.from({ length: SKELETON_COUNT }, (_, i) => (
          <li key={i} className={`border-t border-scaps-border-row first:border-t-0 ${rowClassName}`}>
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
        ))}
      </ul>
    </div>
  );
}

function PageHeader({ children }: { children?: ReactNode }) {
  return (
    <div className="flex min-h-11 items-center justify-between gap-4">
      <h1 id={TITLE_ID} tabIndex={-1} className="font-display text-heading text-scaps-text outline-none">
        Productos
      </h1>
      {children}
    </div>
  );
}

function NewProductLink({ search }: { search: string }) {
  return (
    <Link to={NEW_PRODUCT_PATH} state={adminListState(search)} className={primaryButtonClassName}>
      Nuevo<span className="max-sm:sr-only">&nbsp;producto</span>
    </Link>
  );
}

/** Un mensaje en lugar de la tabla: vacío o con error, siempre con una sola cosa para hacer. */
function ListMessage({ title, text, alert = false, children }: { title: string; text?: string; alert?: boolean; children: ReactNode }) {
  return (
    <div className={`mt-4 flex flex-col items-center gap-2 px-6 py-16 text-center ${tableClassName}`}>
      <h2 className="text-lg font-medium text-scaps-text">{title}</h2>
      {text && (
        <p role={alert ? 'alert' : undefined} className="max-w-md text-sm text-scaps-text-secondary">
          {text}
        </p>
      )}
      <div className="mt-3">{children}</div>
    </div>
  );
}

const EMPTY_TAB: Record<Exclude<ListTab, 'todos'>, { title: string; text: string }> = {
  reponer: {
    title: 'No hay nada para reponer',
    text: `Todo lo que está a la venta tiene más de ${LOW_STOCK_THRESHOLD} unidades.`,
  },
  baja: { title: 'No hay productos de baja', text: 'Acá van a aparecer los que saques de la venta.' },
};

/** Mientras se verifica la sesión: lo mismo que se ve al cargar. */
export function AdminSkeleton() {
  return (
    <main data-stable-scrollbar className={pageClassName}>
      <div className={contentClassName}>
        <PageHeader />
        <AdminListToolbar list={parseAdminList(new URLSearchParams())} counts={{ todos: null, reponer: null, baja: null }} onChange={() => {}} />
        <ListSkeleton />
        <p role="status" className="sr-only">
          Cargando productos…
        </p>
      </div>
    </main>
  );
}

function pageLabel({ page, limit, total }: ProductPage['meta'], shown: number): string {
  if (total <= limit) return total === 1 ? '1 producto' : `${total} productos`;
  const first = (page - 1) * limit + 1;
  return `${first} a ${first + shown - 1} de ${total}`;
}

/** Portada del panel: todos los productos, a la venta y de baja. La ruta está protegida con RequireAdmin. */
export default function Admin() {
  const [params] = useSearchParams();
  const { search } = useLocation();
  const navigate = useNavigate();
  const list = parseAdminList(params);

  const products = useApiQuery<ProductPage>(listApiPath(list));
  const all = useApiQuery<ProductPage>(countApiPath('todos'));
  const restock = useApiQuery<ProductPage>(countApiPath('reponer'));
  const inactive = useApiQuery<ProductPage>(countApiPath('baja'));
  // 404: no hay destacado. Si falla por otro motivo, el aviso no aparece y el listado sigue.
  const featured = useApiQuery<ProductDetail>('/products/featured');
  const [dialog, setDialog] = useState<ProductDialog | null>(null);

  usePanelPage('Panel');

  // Mientras llega otra página, pestaña o búsqueda, queda lo anterior.
  const page = products.data ?? products.previousData;
  const rows = page?.data ?? null;
  const total = page?.meta.total ?? 0;
  const lastPage = Math.max(1, page?.meta.total_pages ?? 1);
  // Una URL vieja, o la última fila de la página que se fue.
  const outOfRange = products.data !== null && total > 0 && list.page > lastPage;
  const noProducts = all.data?.meta.total === 0;

  /** Todo lo que muestra la pantalla, al día y sin vaciarla. */
  async function refresh(): Promise<boolean> {
    const [refreshed] = await Promise.all([
      products.refresh(),
      all.refresh(),
      restock.refresh(),
      inactive.refresh(),
      featured.refresh(),
    ]);
    return refreshed;
  }

  /** Después de un cambio. Si el listado no se pudo releer, se pide de nuevo: mejor el error a la vista que un dato viejo. */
  async function refreshChanged() {
    if (!(await refresh())) products.reload();
  }

  // El stock baja con cada compra: al volver a la pestaña se vuelve a pedir.
  useTabReturn(() => void refresh());

  // La fila sobre la que se actuó. Si con eso sale de esta vista (se repuso, se dio de baja), el foco
  // pasa a la que queda en su lugar en vez de perderse.
  const acted = useRef<{ index: number; rows: ProductDetail[] } | null>(null);
  useEffect(() => {
    if (dialog || !rows || !acted.current || acted.current.rows === rows) return;
    const { index } = acted.current;
    acted.current = null;
    if (document.activeElement !== document.body) return;
    const next = rows[Math.min(index, rows.length - 1)];
    focusField(next ? rowLinkId(next.id) : TITLE_ID, { preventScroll: true });
  }, [dialog, rows]);

  // De vuelta de una edición: su fila, a la vista y con el foco.
  useEffect(() => {
    if (!rows) return;
    const id = takeEdited();
    const link = id === null ? null : document.getElementById(rowLinkId(id));
    const row = link?.closest('li');
    // Si mientras cargaba ya se puso a buscar o a cambiar de vista, no se lo interrumpe.
    if (!link || !row || document.activeElement?.matches('main *')) return;
    row.scrollIntoView({ block: 'center' });
    link.focus({ preventScroll: true });
    // Hay varias con el mismo nombre y la misma foto: un momento de luz dice cuál era.
    row.animate({ backgroundColor: ['var(--color-scaps-border)', 'transparent'] }, { duration: 2000, easing: 'ease-in' });
  }, [rows]);

  // Otra página arranca desde arriba. Con Atrás, el navegador ya vuelve a donde estaba.
  const shownPage = useRef(list.page);
  useEffect(() => {
    if (shownPage.current === list.page) return;
    shownPage.current = list.page;
    window.scrollTo(0, 0);
    focusField(TITLE_ID, { preventScroll: true });
  }, [list.page]);

  useEffect(() => {
    if (outOfRange) void navigate(adminListHref({ ...list, page: lastPage }), { replace: true });
  });

  function change(next: AdminList, options?: { replace?: boolean }) {
    void navigate(adminListHref(next), options);
  }

  async function reactivate(product: ProductDetail) {
    const { show } = useToastStore.getState();
    try {
      await api.patch(`/products/${product.id}`, { activo: true });
      await refreshChanged();
      show({ message: `${product.nombre} volvió a estar a la venta` });
    } catch (error) {
      void refresh();
      show({ message: `No pudimos poner a la venta ${product.nombre}. ${sentence(toApiError(error).message)}`, error: true });
    }
  }

  function handleAction(action: ProductAction, product: ProductDetail) {
    if (rows) acted.current = { index: rows.findIndex(({ id }) => id === product.id), rows };
    if (action === 'reactivate') void reactivate(product);
    else setDialog({ action, product });
  }

  /** Desde el aviso, que se va al reponerlo: sin una fila en su lugar, el foco pasa al título. */
  function restockFeatured(product: ProductDetail) {
    if (rows) acted.current = { index: -1, rows };
    setDialog({ action: 'stock', product });
  }

  function retry() {
    products.reload();
    // El botón desaparece al reintentar: el foco va al título en vez de perderse.
    focusField(TITLE_ID);
  }

  const label = page && !outOfRange ? pageLabel(page.meta, page.data.length) : '';
  const featuredSoldOut = featured.data?.stock === 0 ? featured.data : null;
  const pageLinkClassName = `${secondaryButtonClassName} max-sm:flex-1`;

  if (noProducts) {
    return (
      <main data-stable-scrollbar className={pageClassName}>
        <div className={contentClassName}>
          <PageHeader />
          <ListMessage title="Todavía no hay productos" text="Cargá el primero para que aparezca en la tienda.">
            <Link to={NEW_PRODUCT_PATH} className={primaryButtonClassName}>
              Nuevo producto
            </Link>
          </ListMessage>
        </div>
      </main>
    );
  }

  return (
    <main data-stable-scrollbar className={pageClassName}>
      <div className={contentClassName}>
        <PageHeader>
          <NewProductLink search={search} />
        </PageHeader>

        <AdminListToolbar
          list={list}
          counts={{
            todos: all.data?.meta.total ?? null,
            reponer: restock.data?.meta.total ?? null,
            baja: inactive.data?.meta.total ?? null,
          }}
          onChange={change}
        />

        {featured.error?.status === 404 && (
          <div className="mt-4">
            <LineNotice>
              No hay un producto destacado: la página de inicio muestra una foto fija. Elegí uno con Destacar, en su menú de
              tres puntos.
            </LineNotice>
          </div>
        )}
        {featuredSoldOut && (
          <div className="mt-4 flex flex-wrap items-center gap-x-4">
            <LineNotice>El destacado de la página de inicio, {featuredSoldOut.nombre}, está sin stock.</LineNotice>
            <button
              type="button"
              onClick={() => restockFeatured(featuredSoldOut)}
              className="-my-3 py-3 text-sm font-medium text-scaps-edit underline underline-offset-4 hover:text-scaps-edit/85"
            >
              Cambiar stock
            </button>
          </div>
        )}

        {products.error ? (
          <ListMessage title="No pudimos cargar los productos" text={sentence(products.error.message)} alert>
            <button type="button" onClick={retry} className={secondaryButtonClassName}>
              Reintentar
            </button>
          </ListMessage>
        ) : !page || !rows || outOfRange ? (
          <ListSkeleton />
        ) : rows.length === 0 ? (
          list.q !== '' ? (
            <ListMessage title={`No encontramos “${list.q}”`} text={list.tab === 'todos' ? undefined : 'Puede estar en otra pestaña.'}>
              <button type="button" onClick={() => change({ ...list, q: '', page: 1 })} className={secondaryButtonClassName}>
                Borrar la búsqueda
              </button>
            </ListMessage>
          ) : (
            list.tab !== 'todos' && (
              <ListMessage {...EMPTY_TAB[list.tab]}>
                <Link to={adminListHref({ ...list, tab: 'todos', page: 1 })} className={secondaryButtonClassName}>
                  Ver todos
                </Link>
              </ListMessage>
            )
          )
        ) : (
          <>
            <section
              aria-labelledby={TITLE_ID}
              aria-busy={products.loading}
              // Mientras llega lo nuevo, lo de antes se ve atenuado. Con demora: si tarda poco, no parpadea.
              className={`mt-4 transition-opacity ${tableClassName} ${products.loading ? 'opacity-60 delay-150' : ''}`}
            >
              <TableHeader />
              <ul>
                {rows.map((product) => (
                  <ProductRow
                    key={product.id}
                    product={product}
                    search={search}
                    onAction={(action) => handleAction(action, product)}
                  />
                ))}
              </ul>
            </section>

            <div className="mt-4 flex min-h-11 flex-wrap items-center justify-between gap-x-6 gap-y-3">
              <p className="text-sm text-scaps-text-muted tabular-nums">{label}</p>
              {lastPage > 1 && (
                <nav aria-label="Páginas" className="flex gap-3 max-sm:w-full">
                  {list.page > 1 ? (
                    <Link to={adminListHref({ ...list, page: list.page - 1 })} className={pageLinkClassName}>
                      Anterior
                    </Link>
                  ) : (
                    <span aria-disabled="true" className={`${buttonClassName} border-scaps-border text-scaps-text-annotation max-sm:flex-1`}>
                      Anterior
                    </span>
                  )}
                  {list.page < lastPage ? (
                    <Link to={adminListHref({ ...list, page: list.page + 1 })} className={pageLinkClassName}>
                      Siguiente
                    </Link>
                  ) : (
                    <span aria-disabled="true" className={`${buttonClassName} border-scaps-border text-scaps-text-annotation max-sm:flex-1`}>
                      Siguiente
                    </span>
                  )}
                </nav>
              )}
            </div>
          </>
        )}

        {/* Siempre montado: un lector de pantalla anuncia cada carga y su resultado. */}
        <p role="status" className="sr-only">
          {products.loading ? 'Cargando productos…' : label}
        </p>
      </div>

      {dialog && (
        <ProductDialogs
          dialog={dialog}
          featured={featured.data}
          onChanged={refreshChanged}
          onFailed={() => void refresh()}
          onClose={() => setDialog(null)}
        />
      )}
    </main>
  );
}
