import { useEffect, useState, type ReactNode } from 'react';
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router';
import AdminListToolbar from '@/components/panel/list/AdminListToolbar';
import EmptyList from '@/components/panel/list/EmptyList';
import FeaturedNotice from '@/components/panel/list/FeaturedNotice';
import ListMessage from '@/components/panel/list/ListMessage';
import Pagination from '@/components/panel/list/Pagination';
import ProductTable, { ProductTableSkeleton } from '@/components/panel/list/ProductTable';
import ProductDialogs, { type ProductDialog } from '@/components/panel/ProductDialogs';
import type { ProductAction } from '@/components/panel/ProductMenu';
import { buttonClassName } from '@/components/ui/button';
import { usePanelPage } from '@/hooks/panel/usePanelPage';
import { useProductList } from '@/hooks/panel/useProductList';
import { useRowFocus } from '@/hooks/panel/useRowFocus';
import { sentence } from '@/lib/api';
import { productCount } from '@/lib/format';
import { focusField } from '@/lib/forms';
import { adminListHref, adminListState, LIST_TITLE_ID, parseAdminList, type AdminList } from '@/lib/panel/admin-list';
import { reactivateProduct } from '@/lib/panel/product-actions';
import type { Paginated } from '@/types/pagination';
import type { ProductDetail } from '@/types/product';

const NEW_PRODUCT_PATH = '/admin/productos/nuevo';

const pageClassName = 'flex flex-1 flex-col bg-scaps-canvas px-6 py-6 md:py-7 lg:px-12';
// Centrada, con el mismo ancho que el carrito.
const contentClassName = 'mx-auto flex w-full max-w-311 flex-1 flex-col';

function PageHeader({ children }: { children?: ReactNode }) {
  return (
    <div className="flex min-h-11 items-center justify-between gap-4">
      <h1 id={LIST_TITLE_ID} tabIndex={-1} className="font-display text-heading text-scaps-text outline-none">
        Productos
      </h1>
      {children}
    </div>
  );
}

function NewProductLink({ search }: { search: string }) {
  return (
    <Link to={NEW_PRODUCT_PATH} state={adminListState(search)} className={buttonClassName('edit', 'sm')}>
      Nuevo<span className="max-sm:sr-only">&nbsp;producto</span>
    </Link>
  );
}

/** Mientras se verifica la sesión: lo mismo que se ve al cargar. */
export function AdminSkeleton() {
  return (
    <main data-stable-scrollbar className={pageClassName}>
      <div className={contentClassName}>
        <PageHeader />
        <AdminListToolbar list={parseAdminList(new URLSearchParams())} counts={{ todos: null, reponer: null, baja: null }} onChange={() => {}} />
        <ProductTableSkeleton />
        <p role="status" className="sr-only">
          Cargando productos…
        </p>
      </div>
    </main>
  );
}

function pageLabel({ page, limit, total }: Paginated<ProductDetail>['meta'], shown: number): string {
  if (total <= limit) return productCount(total);
  const first = (page - 1) * limit + 1;
  return `${first} a ${first + shown - 1} de ${total}`;
}

/** Portada del panel: todos los productos, a la venta y de baja. La ruta está protegida con RequireAdmin. */
export default function Admin() {
  const [params] = useSearchParams();
  const { search } = useLocation();
  const navigate = useNavigate();
  const list = parseAdminList(params);

  const products = useProductList(list);
  const { page, lastPage, outOfRange, featured } = products;
  const rows = page?.data ?? null;
  const [dialog, setDialog] = useState<ProductDialog | null>(null);

  usePanelPage('Panel');
  const { rememberRow } = useRowFocus(rows, list.page, dialog !== null);

  useEffect(() => {
    if (outOfRange) void navigate(adminListHref({ ...list, page: lastPage }), { replace: true });
  });

  function change(next: AdminList, options?: { replace?: boolean }) {
    void navigate(adminListHref(next), options);
  }

  function handleAction(action: ProductAction, product: ProductDetail) {
    rememberRow(product.id);
    if (action === 'reactivate') void reactivateProduct(product, products.refreshChanged, () => void products.refresh());
    else setDialog({ action, product });
  }

  /** Desde el aviso, que se va al reponerlo. */
  function restockFeatured(product: ProductDetail) {
    rememberRow();
    setDialog({ action: 'stock', product });
  }

  function retry() {
    products.reload();
    // El botón desaparece al reintentar: el foco va al título en vez de perderse.
    focusField(LIST_TITLE_ID);
  }

  const label = page && !outOfRange ? pageLabel(page.meta, page.data.length) : '';

  if (products.counts.todos === 0) {
    return (
      <main data-stable-scrollbar className={pageClassName}>
        <div className={contentClassName}>
          <PageHeader />
          <ListMessage title="Todavía no hay productos" text="Cargá el primero para que aparezca en la tienda.">
            <Link to={NEW_PRODUCT_PATH} className={buttonClassName('edit', 'sm')}>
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

        <AdminListToolbar list={list} counts={products.counts} onChange={change} />
        <FeaturedNotice featured={featured.data} missing={featured.error?.status === 404} onRestock={restockFeatured} />

        {products.error ? (
          <ListMessage title="No pudimos cargar los productos" text={sentence(products.error.message)} alert>
            <button type="button" onClick={retry} className={buttonClassName('secondary', 'sm')}>
              Reintentar
            </button>
          </ListMessage>
        ) : !rows || outOfRange ? (
          <ProductTableSkeleton />
        ) : rows.length === 0 ? (
          <EmptyList list={list} onClearSearch={() => change({ ...list, q: '', page: 1 })} />
        ) : (
          <>
            <ProductTable rows={rows} busy={products.loading} search={search} onAction={handleAction} />
            <Pagination list={list} lastPage={lastPage} label={label} />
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
          onChanged={products.refreshChanged}
          onFailed={() => void products.refresh()}
          onClose={() => setDialog(null)}
        />
      )}
    </main>
  );
}
