import AlertIcon from '@/components/icons/AlertIcon';
import { formatThousands } from '@/lib/catalog/catalog-filters';
import { LOW_STOCK_THRESHOLD } from '@/lib/catalog/low-stock';
import type { ProductDetail } from '@/types/product';

type Props = {
  product: ProductDetail;
  /** Con la palabra Stock adelante del número: sin un encabezado arriba, solo no dice qué es. */
  named?: boolean;
};

/** El stock en el panel. Si hay que reponer, en naranja; dado de baja no se repone, y va solo el número. */
export default function StockLabel({ product: { stock, activo }, named = false }: Props) {
  const text = formatThousands(String(stock));
  if (!activo || stock > LOW_STOCK_THRESHOLD) return named ? `Stock ${text}` : text;

  return (
    <span className="inline-flex items-center gap-1.5 font-medium whitespace-nowrap text-scaps-warning">
      {stock <= 0 ? (
        <>
          <AlertIcon className="size-4 shrink-0" />
          Sin stock
        </>
      ) : (
        `${stock === 1 ? 'Queda' : 'Quedan'} ${text}`
      )}
    </span>
  );
}
