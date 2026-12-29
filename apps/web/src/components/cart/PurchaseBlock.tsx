import { useId, useRef, useState } from 'react';
import { Link } from 'react-router';
import { buttonClassName } from '@/components/ui/button';
import QuantitySelector from './QuantitySelector';
import LineNotice from '@/components/ui/LineNotice';
import LowStockBadge from '@/components/product/LowStockBadge';
import SoldOutBadge from '@/components/product/SoldOutBadge';
import Spinner from '@/components/ui/Spinner';
import { actionLinkClassName } from '@/components/ui/text-styles';
import { toApiError } from '@/lib/api';
import { getAvailableToAdd } from '@/lib/cart/cart';
import { lowStockLabel } from '@/lib/catalog/low-stock';
import { useCartStatus, useCartStore } from '@/stores/cart-store';
import { useSessionStore } from '@/stores/session-store';
import type { ProductDetail } from '@/types/product';

type Props = {
  product: ProductDetail;
  /** Vuelve a pedir la ficha: el stock cambió o el producto se dio de baja. */
  onStale: () => void;
};

const noticeClassName = 'text-sm text-scaps-text-secondary';

/** Selector de cantidad y Agregar al carrito, debajo de la descripción de la ficha. El stock nunca se muestra. */
export default function PurchaseBlock({ product, onStale }: Props) {
  const userId = useSessionStore((s) => s.user?.id ?? null);
  const cartStatus = useCartStatus();
  const cart = useCartStore((s) => s.cart);

  const [quantity, setQuantity] = useState(1);
  const [adding, setAdding] = useState(false);
  // El candado del doble clic. El estado tarda un render en verse: dos clics
  // que entran juntos leerían los dos adding = false y agregarían dos veces.
  const addingRef = useRef(false);
  const [added, setAdded] = useState(false);
  const [error, setError] = useState<string | null>(null);
  // De qué usuario son esos dos avisos: al cambiar la sesión dejan de mostrarse.
  const [noticeUserId, setNoticeUserId] = useState<string | null>(null);
  const addButtonRef = useRef<HTMLButtonElement>(null);
  const soldOutId = useId();
  const allInCartId = useId();
  const lowStockId = useId();

  const soldOut = product.stock <= 0;
  // El tope sale del carrito: hasta que cargue no se sabe. Tampoco mientras se
  // verifica la sesión, que no se sabe de quién es. Si la carga falló, el botón
  // sigue andando: el backend valida el stock y su respuesta deja el carrito cargado.
  const waiting = cartStatus === 'loading';
  const available = getAvailableToAdd(product, cart);
  const allInCart = !soldOut && !waiting && available <= 0;
  // Mientras espera al carrito, el selector se ve (así nada salta) pero quieto.
  const max = waiting ? Math.max(product.stock, 1) : Math.max(available, 1);
  // Con una sola para agregar no hay nada que elegir: va el botón solo, sin el aviso de tope.
  const showSelector = !soldOut && !allInCart && max > 1;
  // Si el tope bajó (cargó el carrito, cambió el stock), la cantidad elegida baja con él.
  const value = Math.min(quantity, max);
  const unavailable = soldOut || allInCart || waiting;
  const cartFailed = cartStatus === 'error';
  // Deshabilitado, un lector de pantalla lee por qué.
  const disabledReasonId = soldOut ? soldOutId : allInCart ? allInCartId : undefined;
  // Habilitado, oye el cartel de pocas unidades si lo hay.
  const describedById = disabledReasonId ?? (lowStockLabel(product.stock) ? lowStockId : undefined);

  const ownNotices = noticeUserId === userId;
  const showAdded = added && ownNotices;
  const shownError = ownNotices ? error : null;

  function changeQuantity(next: number) {
    setQuantity(next);
    setAdded(false);
    setError(null);
  }

  async function handleAdd() {
    if (addingRef.current || unavailable) return;

    addingRef.current = true;
    setAdding(true);
    setAdded(false);
    setError(null);
    setNoticeUserId(userId);

    try {
      await useCartStore.getState().addItem(product.id, value);
      setQuantity(1);
      setAdded(true);
    } catch (e) {
      const apiError = toApiError(e);

      if (apiError.status === 409 || apiError.status === 404) {
        // Entre que cargó la ficha y el clic cambió el stock o se dio de baja:
        // el aviso es el del backend, y la ficha (con un 404, "Producto no
        // encontrado") y el carrito se vuelven a pedir para quedar al día.
        setError(apiError.message);
        onStale();
        void useCartStore.getState().load();
      } else if (apiError.status === 401) {
        // El store ya cerró la sesión: al volver a tocar, se agrega como visitante.
        // Este aviso es para quien quedó sin sesión.
        setNoticeUserId(null);
        setError('Tu sesión venció y no se agregó. Volvé a intentar.');
      } else {
        setError(apiError.message);
      }
    } finally {
      addingRef.current = false;
      setAdding(false);
    }
  }

  function retryCart() {
    void useCartStore.getState().load();
    // El botón desaparece al reintentar: el foco pasa a Agregar al carrito en vez de perderse.
    addButtonRef.current?.focus();
  }

  return (
    <section aria-label="Comprar" className="flex flex-col gap-3 border-t border-scaps-border pt-6">
      {/* Junto al bloque de compra; con 0 va el de Sin stock y LowStockBadge no se dibuja. */}
      {soldOut && <SoldOutBadge id={soldOutId} className="self-start" />}
      <LowStockBadge id={lowStockId} stock={product.stock} className="self-start" />

      {/* En una fila, con el botón estirado hasta el borde. Si no entra con su texto en un renglón (min-w-38), pasa abajo. */}
      <div className="flex flex-wrap items-start gap-3">
        {showSelector && (
          <QuantitySelector
            value={value}
            max={max}
            onChange={changeQuantity}
            disabled={waiting || adding}
            label={`Cantidad de ${product.nombre}`}
          />
        )}
        {/* aria-disabled y no disabled, como SubmitButton: el botón conserva el foco
            mientras agrega. Los clics de más los ignora handleAdd. */}
        <button
          ref={addButtonRef}
          type="button"
          aria-disabled={unavailable || adding}
          aria-describedby={describedById}
          onClick={() => void handleAdd()}
          className={`${buttonClassName(unavailable || adding ? 'off' : 'primary', 'xs')} min-w-38 flex-1 gap-2 ${adding ? 'cursor-progress' : unavailable ? 'cursor-not-allowed' : ''}`}
        >
          {adding && <Spinner />}
          {adding ? 'Agregando…' : 'Agregar al carrito'}
        </button>
      </div>

      {/* Primero lo que acaba de pasar. Montado aunque esté vacío: así un lector de pantalla lo anuncia.
          Vacío, el margen negativo descuenta su gap, así no separa de más a lo que sigue. */}
      <p role="status" className={`${noticeClassName} -mt-3 not-empty:mt-0`}>
        {showAdded && (
          <>
            Agregado al carrito.{' '}
            {/* Con todas en el carrito, el enlace ya está en el aviso de abajo. */}
            {!allInCart && (
              <Link to="/carrito" className={actionLinkClassName}>
                Ver carrito
              </Link>
            )}
          </>
        )}
      </p>

      {allInCart && (
        <p className={noticeClassName}>
          <span id={allInCartId}>Ya tenés en el carrito todas las unidades disponibles.</span>{' '}
          <Link to="/carrito" className={actionLinkClassName}>
            Ver carrito
          </Link>
        </p>
      )}

      {/* Informa y nada más: el botón sigue andando. */}
      {cartFailed && (
        <LineNotice alert>
          No pudimos cargar tu carrito.{' '}
          <button type="button" onClick={retryCart} className={actionLinkClassName}>
            Reintentar
          </button>
        </LineNotice>
      )}

      {shownError && <LineNotice alert>{shownError}</LineNotice>}
    </section>
  );
}
