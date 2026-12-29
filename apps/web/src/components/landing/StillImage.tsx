import ProductImage from '@/components/product/ProductImage';
import type { GalleryImage } from '@/types/product';

/** Una foto entera, centrada en el visor: el área clara de la foto queda como una vitrina. */
export default function StillImage({ image }: { image: Pick<GalleryImage, 'url' | 'alt'> }) {
  return (
    // El cuadrado más grande que entra, centrado: cqw y cqh miden el renglón de la gorra.
    <div className="absolute inset-0 flex items-center justify-center bg-[radial-gradient(ellipse_closest-side_at_50%_50%,var(--color-scaps-spotlight),transparent)]">
      <div className="w-[min(92cqw,92cqh)]">
        <ProductImage image={image} aspect="square" />
      </div>
    </div>
  );
}
