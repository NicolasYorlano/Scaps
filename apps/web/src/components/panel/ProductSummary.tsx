import ProductImage from '@/components/product/ProductImage';
import StockLabel from './StockLabel';
import { coverImage } from '@/lib/panel/product-images';
import type { ProductDetail } from '@/types/product';

/** De qué producto habla un diálogo del panel: varios comparten nombre y foto, y los distingue la dirección. */
export default function ProductSummary({ product, showStock = true }: { product: ProductDetail; showStock?: boolean }) {
  const image = coverImage(product);

  return (
    <div className="flex items-center gap-3 rounded-scaps border border-scaps-border-row bg-scaps-canvas p-3 leading-snug">
      <div className="w-14 shrink-0">
        {image ? (
          <ProductImage image={image} aspect="square" decorative priority />
        ) : (
          <span className="block aspect-square rounded-scaps bg-scaps-placeholder" />
        )}
      </div>
      <div className="flex min-w-0 flex-col gap-0.5">
        <p className="line-clamp-2 text-[0.9375rem] font-medium wrap-break-word text-scaps-text">{product.nombre}</p>
        <p className="text-xs wrap-break-word text-scaps-text-muted">{product.slug}</p>
        {showStock && (
          <p className="text-sm text-scaps-text-secondary tabular-nums">
            <StockLabel product={product} named />
          </p>
        )}
      </div>
    </div>
  );
}
