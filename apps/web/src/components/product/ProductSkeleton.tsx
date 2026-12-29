import { ProductGallerySkeleton } from './ProductGallery';
import ProductLayout, { productTitleClassName } from './ProductLayout';

// Misma forma que la ficha cargada: nada salta cuando llega el producto.
// Cada barra, con su margen, mide lo que el renglón de texto que reemplaza.
export default function ProductSkeleton() {
  return (
    <>
      <h1 className="sr-only">Cargando producto…</h1>
      <ProductLayout
        loading
        header={
          <>
            {/* h-lh: mide un renglón del título, sea cual sea el tamaño de pantalla. */}
            <div className={productTitleClassName}>
              <div className="flex h-lh items-center">
                <div className="h-[0.55em] w-2/3 rounded-full bg-scaps-placeholder" />
              </div>
              {/* Desde lg, más grande y en una columna angosta, el nombre ocupa dos. */}
              <div className="hidden h-lh items-center lg:flex">
                <div className="h-[0.55em] w-4/5 rounded-full bg-scaps-placeholder" />
              </div>
            </div>
            <div className="flex h-lh items-center text-price">
              <div className="h-[0.55em] w-32 rounded-full bg-scaps-placeholder" />
            </div>
          </>
        }
        gallery={<ProductGallerySkeleton />}
      >
        <div className="flex flex-col gap-2.5 py-1.5">
          <div className="h-3 rounded-full bg-scaps-placeholder" />
          <div className="h-3 rounded-full bg-scaps-placeholder" />
          <div className="h-3 w-3/5 rounded-full bg-scaps-placeholder" />
        </div>
        {/* El bloque de compra: la fila del selector y el botón. */}
        <div className="flex flex-wrap gap-3 border-t border-scaps-border pt-6">
          <div className="h-11 w-36 rounded-scaps bg-scaps-placeholder" />
          <div className="h-11 min-w-38 flex-1 rounded-scaps bg-scaps-placeholder" />
        </div>
      </ProductLayout>
    </>
  );
}
