import { useEffect } from 'react';
import { Link, NavigationType, useLocation, useNavigationType, useParams } from 'react-router';
import { buttonClassName } from '@/components/ui/button';
import ProductBreadcrumb from '@/components/product/ProductBreadcrumb';
import ProductGallery from '@/components/product/ProductGallery';
import ProductLayout, { productTitleClassName } from '@/components/product/ProductLayout';
import ProductSkeleton from '@/components/product/ProductSkeleton';
import PurchaseBlock from '@/components/cart/PurchaseBlock';
import RelatedProducts from '@/components/catalog/RelatedProducts';
import { actionLinkClassName } from '@/components/ui/text-styles';
import { useApiQuery } from '@/hooks/useApi';
import { useCartRefresh } from '@/hooks/cart/useCartRefresh';
import { usePageTitle } from '@/hooks/usePageTitle';
import { catalogPath } from '@/lib/catalog/catalog-return';
import { focusField } from '@/lib/forms';
import { formatPrice } from '@/lib/format';
import type { ProductDetail } from '@/types/product';

const pageClassName = 'flex flex-1 flex-col bg-scaps-canvas px-6 py-8 lg:px-12 lg:py-12';

// Centrada y con el ancho justo de su contenido: la foto (700) y, desde lg, también las miniaturas (80) y los datos (384) con sus separaciones.
const contentClassName = 'mx-auto w-full max-w-175 lg:max-w-311';

/** /producto/:slug, la ficha: las fotos y el 3D, el precio, la descripción y la compra. */
export default function Producto() {
  const { slug = '' } = useParams<{ slug: string }>();
  const catalog = catalogPath(useLocation().state);
  const navigationType = useNavigationType();
  // keep: una ficha ya vista aparece al instante, mientras se vuelve a pedir.
  const { data, error, loading, reload, refresh } = useApiQuery<ProductDetail>(`/products/${encodeURIComponent(slug)}`, { keep: true });
  // El tope para agregar depende de lo que ya hay en el carrito: pudo cambiar en otra pestaña.
  useCartRefresh();

  // La API tiene rutas propias bajo /products (featured): si devuelve otro producto que el pedido, no hay ficha.
  const product = data?.slug === slug ? data : null;
  const notFound = error?.status === 404 || (data !== null && !product);
  const failed = !notFound && !loading && !product;

  // La SPA no vuelve sola arriba al cambiar de ruta.
  useEffect(() => {
    window.scrollTo(0, 0);
    // Llegando por un enlace, el Tab arranca en el contenido y no donde quedó la card que se tocó.
    // preventScroll: el contenedor es más alto que la pantalla y enfocarlo correría la página.
    if (navigationType !== NavigationType.Pop) focusField('contenido', { preventScroll: true });
  }, [slug, navigationType]);

  const heading =
    product?.nombre ??
    (notFound
      ? 'Producto no encontrado'
      : failed
        ? 'No pudimos cargar el producto'
        : 'Cargando producto…');
  usePageTitle(heading);

  return (
    <main
      className={
        notFound || failed
          ? `${pageClassName} items-center justify-center gap-4 text-center`
          : pageClassName
      }
    >
      {/* Siempre montado: un lector de pantalla oye la carga y en qué terminó. Del error avisa su propio alert. */}
      <p role="status" className="sr-only">
        {failed ? '' : heading}
      </p>

      {notFound ? (
        <>
          <h1 className="font-display text-heading text-scaps-text">
            Producto no encontrado
          </h1>
          <p className="text-sm text-scaps-text-secondary">
            El producto que buscás no existe o ya no está disponible.
          </p>
          <Link to={catalog} className={`text-sm ${actionLinkClassName}`}>
            Volver al catálogo
          </Link>
        </>
      ) : failed ? (
        <>
          <h1 className="font-display text-heading text-scaps-text">
            No pudimos cargar el producto
          </h1>
          <p role="alert" className="text-sm text-scaps-text-secondary">
            {error?.message ?? 'Volvé a intentar en un momento.'}
          </p>
          {/* El botón desaparece al reintentar: el foco va al contenido. */}
          <button
            type="button"
            onClick={() => {
              reload();
              focusField('contenido', { preventScroll: true });
            }}
            className={buttonClassName('primary')}
          >
            Reintentar
          </button>
          <Link to={catalog} className={`text-sm ${actionLinkClassName}`}>
            Volver al catálogo
          </Link>
        </>
      ) : (
        <div className={contentClassName}>
          <ProductBreadcrumb name={product?.nombre} />

          {product ? (
            <ProductLayout
              header={
                <>
                  <h1 className={`font-display text-balance wrap-break-word text-scaps-text ${productTitleClassName}`}>{product.nombre}</h1>
                  {/* El Sin stock va en el bloque de compra, junto al botón deshabilitado. */}
                  <p className="text-price text-scaps-text">{formatPrice(product.precio)}</p>
                </>
              }
              gallery={<ProductGallery key={product.slug} product={product} />}
            >
              {product.descripcion && (
                <p className="text-sm leading-relaxed wrap-break-word whitespace-pre-line text-scaps-text-secondary">
                  {product.descripcion}
                </p>
              )}
              {/* key: al pasar a otra ficha, la cantidad y los avisos arrancan de cero. */}
              <PurchaseBlock key={product.slug} product={product} onStale={() => void refresh()} />
            </ProductLayout>
          ) : (
            <ProductSkeleton />
          )}

          <RelatedProducts currentSlug={slug} currentName={product?.nombre} />
        </div>
      )}
    </main>
  );
}
