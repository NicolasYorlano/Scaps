import ConfirmDialog from '@/components/ui/ConfirmDialog';
import type { ProductAction } from './ProductMenu';
import ProductSummary from './ProductSummary';
import StockDialog from './StockDialog';
import { api } from '@/lib/api';
import { formatThousands } from '@/lib/catalog/catalog-filters';
import { useToastStore } from '@/stores/toast-store';
import type { ProductDetail } from '@/types/product';

/** Lo que se está por hacer y con qué producto. Volver a poner a la venta no pasa por acá: no pregunta. */
export type ProductDialog = { action: Exclude<ProductAction, 'reactivate'>; product: ProductDetail };

type Props = {
  dialog: ProductDialog;
  /** El destacado de hoy: es el que sale al elegir otro. */
  featured: ProductDetail | null;
  /** Ya se guardó: la pantalla se pone al día antes de que el diálogo se cierre. */
  onChanged: () => Promise<unknown>;
  /** No se pudo: quizás cambió desde otra pestaña, y la pantalla se pone al día. */
  onFailed?: () => void;
  onClose: () => void;
};

function stockMessage(nombre: string, stock: number): string {
  if (stock === 0) return `${nombre} quedó sin stock`;
  return `${nombre} ahora tiene ${formatThousands(String(stock))} ${stock === 1 ? 'unidad' : 'unidades'}`;
}

/** Los diálogos del menú ⋯: hacen el pedido y avisan cómo salió. */
export default function ProductDialogs({ dialog: { action, product }, featured, onChanged, onFailed, onClose }: Props) {
  const { nombre } = product;

  async function run(request: Promise<unknown>, message: string) {
    try {
      await request;
    } catch (error) {
      onFailed?.();
      throw error;
    }
    await onChanged();
    useToastStore.getState().show({ message });
  }

  if (action === 'stock') {
    return (
      <StockDialog
        product={product}
        onSave={(stock) => run(api.patch(`/products/${product.id}`, { stock }), stockMessage(nombre, stock))}
        onClose={onClose}
      />
    );
  }

  if (action === 'feature') {
    return (
      <ConfirmDialog
        open
        tone="feature"
        title="¿Destacar este producto?"
        message={
          <>
            <p>Es el que se ve en la página de inicio de la tienda.</p>
            <p className="mt-2 text-xs font-medium tracking-[0.06em] text-scaps-text-muted uppercase">Entra</p>
            <ProductSummary product={product} />
            {featured && (
              <>
                <p className="mt-2 text-xs font-medium tracking-[0.06em] text-scaps-text-muted uppercase">Sale</p>
                <ProductSummary product={featured} />
              </>
            )}
          </>
        }
        confirmLabel="Destacar"
        onConfirm={() =>
          run(
            api.put('/products/featured', { product_id: product.id }),
            `La página de inicio ahora muestra ${nombre}`,
          )
        }
        onClose={onClose}
      />
    );
  }

  return (
    <ConfirmDialog
      open
      title="¿Dar de baja este producto?"
      message={
        <>
          <div className="my-1">
            <ProductSummary product={product} />
          </div>
          <p>Deja de verse en la tienda. Después lo podés volver a poner a la venta.</p>
          {product.destacado && (
            <p>Es el destacado: la página de inicio va a mostrar una foto fija hasta que elijas otro.</p>
          )}
        </>
      }
      confirmLabel="Dar de baja"
      onConfirm={() => run(api.delete(`/products/${product.id}`), `${nombre} ya no está a la venta`)}
      onClose={onClose}
    />
  );
}
