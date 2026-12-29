import { useEffect } from 'react';
import { NavigationType, useNavigationType } from 'react-router';
import { buttonClassName } from '@/components/ui/button';
import CartList, { CartListSkeleton } from '@/components/cart/CartList';
import CartSummary, { CartSummarySkeleton } from '@/components/cart/CartSummary';
import CheckoutBar from '@/components/cart/CheckoutBar';
import EmptyCart from '@/components/cart/EmptyCart';
import ExpiredSessionNotice from '@/components/cart/ExpiredSessionNotice';
import FormAlert from '@/components/ui/FormAlert';
import RelatedProducts from '@/components/catalog/RelatedProducts';
import SavedItemsNotice from '@/components/cart/SavedItemsNotice';
import StaleCartNotice from '@/components/cart/StaleCartNotice';
import { useCartRefresh } from '@/hooks/cart/useCartRefresh';
import { useCheckout } from '@/hooks/cart/useCheckout';
import { useLineChanges } from '@/hooks/cart/useLineChanges';
import { usePageTitle } from '@/hooks/usePageTitle';
import { useReached } from '@/hooks/useReached';
import { sentence } from '@/lib/api';
import { checkoutReason } from '@/lib/cart/cart';
import { focusField } from '@/lib/forms';
import { useCartStatus, useCartStore, useCartUnitCount } from '@/stores/cart-store';

const TITLE_ID = 'cart-title';

const pageClassName = 'flex flex-1 flex-col bg-scaps-canvas px-6 py-8 lg:px-12 lg:py-12';
// Centrada, con el mismo ancho que la ficha.
const contentClassName = 'mx-auto flex w-full max-w-311 flex-col';

// Desde lg el resumen va al costado (360 px, separado 32), como en la guía; antes, debajo de los ítems.
const layoutClassName =
  'mt-6 grid grid-cols-[minmax(0,1fr)] items-start gap-8 lg:grid-cols-[minmax(0,1fr)_22.5rem]';

// Misma forma que el carrito cargado: nada salta cuando llega.
function CartSkeleton() {
  return (
    <div aria-hidden="true" className={`${layoutClassName} motion-safe:animate-pulse`}>
      <CartListSkeleton />
      <CartSummarySkeleton />
    </div>
  );
}

/** Pantalla del carrito, el de la cuenta o el de un visitante. Finalizar compra pide la cuenta: /pedido está protegida. */
export default function Carrito() {
  const cart = useCartStore((s) => s.cart);
  const status = useCartStatus();
  const loadError = useCartStore((s) => s.error);
  const units = useCartUnitCount();
  const navigationType = useNavigationType();

  const { drafts, removing, updating, failure, announcement, setQuantity, remove, settle } = useLineChanges();
  useCartRefresh();
  usePageTitle('Carrito');
  const { finishing, checkout } = useCheckout(settle);
  // La barra del celular acompaña hasta llegar al resumen. Antes de medirlo no asoma, y al
  // seguir bajando no vuelve: taparía el pie de página.
  const { ref: summaryRef, reached: summaryReached } = useReached();

  useEffect(() => {
    // La SPA no vuelve sola arriba al cambiar de ruta (se llega, por ejemplo, desde el Ver carrito de la ficha).
    window.scrollTo(0, 0);
    // Llegando por un enlace, el foco va al título: un lector de pantalla anuncia la pantalla.
    if (navigationType !== NavigationType.Pop) focusField(TITLE_ID, { preventScroll: true });
  }, [navigationType]);

  const items = cart?.items ?? [];
  const loading = status === 'loading';
  const failed = status === 'error';
  const reason = checkoutReason(items);
  // El aviso de una línea que ya no está (por ejemplo, se quitó desde otra pestaña) va arriba de todo.
  const orphanFailure = failure && !items.some((item) => item.id === failure.itemId) ? failure : null;

  function retry() {
    void useCartStore.getState().load();
    // El botón desaparece al reintentar: el foco va al título en vez de perderse.
    focusField(TITLE_ID);
  }

  return (
    <main data-stable-scrollbar className={pageClassName}>
      <div className={contentClassName}>
        {/* mb en em: la "g" de otros títulos baja de la caja; mismo aire que el catálogo. */}
        <h1 id={TITLE_ID} tabIndex={-1} className="mb-[0.25em] font-display text-title text-scaps-text outline-none">
          Carrito
        </h1>

        {/* Siempre montado: un lector de pantalla oye la carga y cada cambio. */}
        <p role="status" className="sr-only">
          {loading ? 'Cargando tu carrito…' : announcement}
        </p>

        {orphanFailure && (
          <div className="mt-6">
            <FormAlert messages={[sentence(orphanFailure.message)]} />
          </div>
        )}

        {/* Volver a pedirlo (después de un 409) falló: el carrito anterior queda a la vista. */}
        {cart && loadError && <StaleCartNotice>No pudimos actualizar tu carrito. {loadError.message}</StaleCartNotice>}

        {/* Con el carrito vacío no va: ahí EmptyCart ya le ofrece ingresar. */}
        {(loading || items.length > 0) && <ExpiredSessionNotice />}
        {items.length > 0 && <SavedItemsNotice className="mt-6" />}

        {loading ? (
          <CartSkeleton />
        ) : failed ? (
          <section className="mt-6 flex flex-col items-center gap-4 rounded-scaps border border-scaps-border bg-scaps-card px-6 py-16 text-center">
            <h2 className="font-display text-heading text-scaps-text">No pudimos cargar tu carrito</h2>
            <p role="alert" className="max-w-md text-sm text-scaps-text-secondary">
              {loadError?.message ?? 'Volvé a intentar en un momento.'}
            </p>
            <button type="button" onClick={retry} className={buttonClassName('primary')}>
              Reintentar
            </button>
          </section>
        ) : cart === null || items.length === 0 ? (
          <EmptyCart />
        ) : (
          <div className={layoutClassName}>
            <CartList
              items={items}
              drafts={drafts}
              removing={removing}
              failure={failure}
              onQuantityChange={setQuantity}
              onRemove={remove}
            />
            <CartSummary
              ref={summaryRef}
              units={units}
              total={cart.total}
              updating={updating}
              reason={reason}
              finishing={finishing}
              onCheckout={() => void checkout()}
            />
            <CheckoutBar
              total={cart.total}
              updating={updating}
              reason={reason}
              finishing={finishing}
              onCheckout={() => void checkout()}
              hidden={summaryReached}
            />
          </div>
        )}

        {/* Recién con el carrito cargado: antes no se sabe cuáles dejar afuera. */}
        {!loading && !failed && <RelatedProducts excludeNames={items.map((item) => item.producto.nombre)} />}
      </div>
    </main>
  );
}
