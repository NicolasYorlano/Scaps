import LineNotice from '@/components/ui/LineNotice';
import type { ProductDetail } from '@/types/product';

type Props = {
  featured: ProductDetail | null;
  /** Se sabe que no hay ninguno elegido. */
  missing: boolean;
  onRestock: (product: ProductDetail) => void;
};

/** Aviso de que la página de inicio no tiene un destacado, o de que el elegido está sin stock. */
export default function FeaturedNotice({ featured, missing, onRestock }: Props) {
  if (missing) {
    return (
      <div className="mt-4">
        <LineNotice>
          No hay un producto destacado: la página de inicio muestra una foto fija. Elegí uno con Destacar, en su menú de
          tres puntos.
        </LineNotice>
      </div>
    );
  }

  if (featured?.stock !== 0) return null;

  return (
    <div className="mt-4 flex flex-wrap items-center gap-x-4">
      <LineNotice>El destacado de la página de inicio, {featured.nombre}, está sin stock.</LineNotice>
      <button
        type="button"
        onClick={() => onRestock(featured)}
        className="-my-3 py-3 text-sm font-medium text-scaps-edit underline underline-offset-4 hover:text-scaps-edit/85"
      >
        Cambiar stock
      </button>
    </div>
  );
}
