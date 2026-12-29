import PanelSection from '@/components/panel/PanelSection';
import StoreLink from '@/components/panel/StoreLink';
import { fieldLabelClassName } from '@/components/ui/text-styles';
import type { ProductDetail } from '@/types/product';

const dateFormat = new Intl.DateTimeFormat('es-AR', { dateStyle: 'long' });

/** El recuadro "En la tienda" de un producto guardado: su ruta y desde cuándo está. */
export default function StoreInfo({ product }: { product: ProductDetail }) {
  const storePath = `/producto/${product.slug}`;

  return (
    <PanelSection id="store-title" title="En la tienda">
      <dl className="flex flex-col gap-4 text-sm">
        <div className="flex flex-col gap-1">
          <dt className={fieldLabelClassName}>Ruta</dt>
          <dd className="min-w-0 wrap-break-word text-scaps-text">
            {product.activo ? (
              <StoreLink to={storePath} className="-my-3 max-w-full py-3 underline underline-offset-4">
                <span className="min-w-0 break-all">{storePath}</span>
              </StoreLink>
            ) : (
              storePath
            )}
          </dd>
          <dd className="text-balance text-scaps-text-muted">La ruta no cambia aunque cambies el nombre.</dd>
        </div>
        <div className="flex flex-col gap-1">
          <dt className={fieldLabelClassName}>Creado</dt>
          <dd className="text-scaps-text">{dateFormat.format(new Date(product.creado_en))}</dd>
        </div>
      </dl>
    </PanelSection>
  );
}

/** El mismo recuadro en el alta: la ruta que va a tener, o null si todavía no hay nombre. */
export function NewStoreInfo({ path }: { path: string | null }) {
  return (
    <PanelSection id="store-title" title="En la tienda">
      <dl className="flex flex-col gap-1 text-sm">
        <dt className={fieldLabelClassName}>Ruta</dt>
        <dd className={`min-w-0 break-all ${path ? 'text-scaps-text' : 'text-scaps-text-muted'}`}>
          {path ?? 'Se arma con el nombre.'}
        </dd>
        <dd className="text-balance text-scaps-text-muted">Una vez creado no cambia, aunque cambies el nombre.</dd>
      </dl>
    </PanelSection>
  );
}
