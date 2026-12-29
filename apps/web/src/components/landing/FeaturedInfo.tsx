import { Link } from 'react-router';
import SoldOutBadge from '@/components/product/SoldOutBadge';
import { formatPrice } from '@/lib/format';
import type { ProductDetail } from '@/types/product';

/** Qué producto es el destacado. El nombre es el enlace a su ficha y todo el bloque, su área de toque. */
export default function FeaturedInfo({ product }: { product: ProductDetail }) {
  return (
    // El anillo de foco va en el bloque: el del enlace lo recortaría el line-clamp del nombre.
    <div className="group relative flex max-w-xl flex-col items-center gap-1 rounded-scaps text-center has-[a:focus-visible]:outline-2 has-[a:focus-visible]:outline-offset-4 has-[a:focus-visible]:outline-scaps-text landscape:short:items-start landscape:short:text-left">
      <p className="text-xs font-semibold tracking-[0.14em] text-scaps-text-muted uppercase">
        Destacada
      </p>
      {/* font-semibold: los trazos finos de Bodoni, más gruesos, no se pierden sobre el fondo oscuro. */}
      {/* Dos renglones como mucho; el nombre completo queda en el title. */}
      <h2
        title={product.nombre}
        className="line-clamp-2 font-display text-2xl leading-tight font-semibold wrap-break-word text-scaps-text md:text-[1.875rem]"
      >
        <Link to={`/producto/${product.slug}`} className="outline-none after:absolute after:inset-0">
          {product.nombre}
        </Link>
      </h2>
      <p className="flex flex-wrap items-center justify-center gap-x-2 gap-y-1 text-sm font-medium text-scaps-text-secondary tabular-nums md:text-[0.9375rem] landscape:short:justify-start">
        {formatPrice(product.precio)}
        {/* Solo Sin stock: el de pocas unidades, pegado al precio gris, le ganaría (va en la card y en la ficha). */}
        {product.stock <= 0 && <SoldOutBadge />}
        {/* A la vista dice a dónde lleva; para un lector de pantalla el enlace ya es el nombre. */}
        <span aria-hidden="true" className="text-scaps-border-input">
          |
        </span>
        <span
          aria-hidden="true"
          className="text-scaps-text underline decoration-1 underline-offset-4 group-hover:text-scaps-text-secondary"
        >
          Ver producto
        </span>
        <svg
          aria-hidden="true"
          viewBox="0 0 16 16"
          className="h-3.5 w-3.5 fill-none stroke-current stroke-[1.25] transition-transform group-hover:translate-x-0.5 motion-reduce:transition-none"
        >
          <path d="M2.5 8h11M9 3.5 13.5 8 9 12.5" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </p>
    </div>
  );
}
