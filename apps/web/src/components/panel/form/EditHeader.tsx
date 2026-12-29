import FeatureBadge from '@/components/panel/FeatureBadge';
import ProductMenu, { type ProductAction } from '@/components/panel/ProductMenu';
import StoreLink from '@/components/panel/StoreLink';
import { buttonClassName } from '@/components/ui/button';
import { EDIT_TITLE_ID } from '@/lib/panel/product-edit';
import type { ProductDetail } from '@/types/product';

type Props = {
  /** Como está guardado: lo que se está escribiendo no cambia el título. */
  product: ProductDetail;
  saving: boolean;
  onAction: (action: ProductAction) => void;
};

/** El nombre del producto, cómo está en la tienda y lo que se hace con él sin editarlo. */
export default function EditHeader({ product, saving, onAction }: Props) {
  return (
    <header className="mt-2 flex items-start justify-between gap-4">
      <div className="min-w-0">
        <h1 id={EDIT_TITLE_ID} tabIndex={-1} className="font-display text-heading wrap-break-word text-scaps-text outline-none">
          {product.nombre}
        </h1>
        <p className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-scaps-text-secondary">
          {product.activo ? 'A la venta' : 'De baja: no se ve en la tienda'}
          {product.destacado && <FeatureBadge>Destacado</FeatureBadge>}
        </p>
      </div>
      {/* inert: lo del menú no se cruza con un guardado en curso. */}
      <div inert={saving} className="-mr-3.5 flex shrink-0 items-center gap-1 max-md:-mt-1">
        {product.activo && (
          <StoreLink to={`/producto/${product.slug}`} className={`max-md:hidden ${buttonClassName('secondary', 'sm')}`}>
            Ver en la tienda
          </StoreLink>
        )}
        <ProductMenu product={product} onAction={onAction} editing />
      </div>
    </header>
  );
}
