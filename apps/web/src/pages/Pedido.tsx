import { useEffect, useRef, useState } from 'react';
import { Link, Navigate } from 'react-router';
import { buttonClassName } from '@/components/ui/button';
import LineNotice from '@/components/ui/LineNotice';
import OrderActions, { OrderActionsSkeleton } from '@/components/order/OrderActions';
import OrderHeader, { ORDER_TITLE_ID, OrderHeaderSkeleton } from '@/components/order/OrderHeader';
import OrderItems, { OrderItemsSkeleton } from '@/components/order/OrderItems';
import SavedItemsNotice from '@/components/cart/SavedItemsNotice';
import { SLOW_SERVER_MESSAGE } from '@/components/layout/SlowServerNotice';
import StaleCartNotice from '@/components/cart/StaleCartNotice';
import { FRESH_MS, useCartRefresh } from '@/hooks/cart/useCartRefresh';
import { usePurchase } from '@/hooks/cart/usePurchase';
import { usePageTitle } from '@/hooks/usePageTitle';
import { sentence } from '@/lib/api';
import { isCheckoutReady } from '@/lib/cart/cart';
import { focusField } from '@/lib/forms';
import { useCartStatus, useCartStore } from '@/stores/cart-store';
import { useRequestStore } from '@/stores/request-store';

// Cierre del recorrido del MVP. No hay orden en la base (el checkout real llega después), así que
// esta pantalla no afirma que se compró nada: nada de "compra confirmada" ni un número de pedido.
// La compra se simula: descuenta el stock y vacía el carrito, y la pantalla dice que fue una simulación.

// md:short: es una pantalla ancha y baja (una notebook): todo va más apretado, para que entren las acciones.
const pageClassName = 'flex flex-1 flex-col bg-scaps-canvas px-6 py-8 md:py-16 md:short:py-4';
// Card centrada de 520 px, como el resultado de pago de la guía; en el celular, a todo el ancho.
const cardClassName = 'mx-auto w-full max-w-130 rounded-scaps border border-scaps-border bg-scaps-card p-5 md:p-8';
// La comparten el pedido y su esqueleto.
const noteClassName = 'mt-6 md:short:mt-4';

/** El aviso de servidor lento, dentro de la pantalla: el flotante taparía las acciones. */
function SlowNotice({ className }: { className: string }) {
  const isSlow = useRequestStore((s) => s.isSlow);
  if (!isSlow) return null;

  return (
    <p role="status" className={`text-sm text-scaps-text-secondary ${className}`}>
      {SLOW_SERVER_MESSAGE}
    </p>
  );
}

// Misma forma que la card cargada: nada salta cuando llega el carrito.
// Cada barra va en una caja con la letra de lo que reemplaza + h-lh, así mide su renglón.
function OrderSkeleton() {
  return (
    <div aria-hidden="true" className={`${cardClassName} motion-safe:animate-pulse`}>
      <OrderHeaderSkeleton />
      <OrderItemsSkeleton />
      <div className={`${noteClassName} flex h-lh items-center text-sm`}>
        <div className="h-3 w-3/5 rounded-full bg-scaps-placeholder" />
      </div>
      <OrderActionsSkeleton />
    </div>
  );
}

/** /pedido: el cierre del recorrido. Pide la cuenta, y solo se muestra con un carrito válido. */
export default function Pedido() {
  const cart = useCartStore((s) => s.cart);
  const status = useCartStatus();
  const loadError = useCartStore((s) => s.error);
  const syncedAt = useCartStore((s) => s.syncedAt);
  // Entrando con una copia vieja (Atrás, Adelante) no se afirma nada: se espera la que pide useCartRefresh.
  const [freshFrom] = useState(() => Date.now() - FRESH_MS);
  const [retrying, setRetrying] = useState(false);
  const { sending, purchase, purchaseError, simulate } = usePurchase();
  // El foco va al título una sola vez, al llegar: no cada vez que cambia el carrito.
  const focused = useRef(false);
  useCartRefresh();

  const confirmed = syncedAt >= freshFrom;
  const stale = cart !== null && !confirmed;
  // Al recargar, el primer instante el store todavía está vacío: hay que esperar a que cargue
  // antes de decidir, o la recarga redirigiría siempre.
  const failed = status === 'error' || (stale && loadError !== null && !retrying);
  const loading = !failed && (status === 'loading' || stale);
  const ready = cart !== null && confirmed && isCheckoutReady(cart);
  // Con la compra hecha o viajando el carrito ya puede estar vacío: manda lo que se compró.
  const busy = sending !== null;
  const done = purchase !== null;
  const order = sending ?? (ready ? cart : null);
  usePageTitle(done ? 'Compra simulada' : 'Tu pedido');

  useEffect(() => {
    // Se llega desde el resumen del carrito, que en el celular está al final de la página.
    window.scrollTo(0, 0);
  }, []);

  useEffect(() => {
    if (!ready || focused.current) return;
    focused.current = true;
    // Solo si el foco quedó suelto, o en el contenedor que lo recibe al reintentar:
    // a quien ya está en otra cosa (el menú, un enlace) no se lo saca.
    const active = document.activeElement;
    if (active === null || active === document.body || active.id === 'contenido') {
      focusField(ORDER_TITLE_ID, { preventScroll: true });
    }
  }, [ready]);

  useEffect(() => {
    if (!done) return;
    // El botón que se tocó ya no está: el título nuevo, arriba de todo, recibe el foco.
    window.scrollTo(0, 0);
    focusField(ORDER_TITLE_ID, { preventScroll: true });
  }, [done]);

  function retry() {
    setRetrying(true);
    void useCartStore.getState().load().finally(() => setRetrying(false));
    // El botón desaparece al reintentar: el foco no se pierde.
    focusField('contenido', { preventScroll: true });
  }

  // Carrito vacío o con una línea que se pasa del stock (escribiendo la URL o volviendo con Atrás):
  // de vuelta al carrito, que dice qué ajustar. replace: Atrás no vuelve a rebotar acá.
  if (!done && !busy && cart !== null && confirmed && !ready) return <Navigate to="/carrito" replace />;

  return (
    <main data-stable-scrollbar className={pageClassName}>
      {/* Siempre montado: un lector de pantalla oye la carga. */}
      <p role="status" className="sr-only">
        {loading ? 'Cargando tu pedido…' : ''}
      </p>

      {purchase ? (
        <div className={cardClassName}>
          <OrderHeader title="Compra simulada">
            Scaps es un proyecto demo: no se cobró nada y no vas a recibir ningún producto.
          </OrderHeader>
          <OrderItems cart={purchase} title="Resumen de la compra" />
          <Link to="/catalogo" className={`${buttonClassName('primary')} mt-8 md:short:mt-5`}>
            Volver al catálogo
          </Link>
        </div>
      ) : failed ? (
        // Si la carga falla, el error con Reintentar, no la redirección: no se sabe cómo está el carrito.
        <section className={`${cardClassName} flex flex-col items-center gap-4 py-12 text-center md:py-12`}>
          <h1 id={ORDER_TITLE_ID} tabIndex={-1} className="font-display text-heading text-scaps-text outline-none">
            No pudimos cargar tu pedido
          </h1>
          <p role="alert" className="max-w-md text-sm text-scaps-text-secondary">
            {loadError?.message ?? 'Volvé a intentar en un momento.'}
          </p>
          <button type="button" onClick={retry} className={buttonClassName('primary')}>
            Reintentar
          </button>
        </section>
      ) : order ? (
        <div className={cardClassName}>
          <OrderHeader title="Tu pedido está listo">
            Scaps es un proyecto demo: el pago en línea llega en la próxima etapa.
          </OrderHeader>

          {/* Volver a pedirlo falló con el pedido ya a la vista: queda como estaba, con el aviso. */}
          {loadError && !busy && <StaleCartNotice>No pudimos actualizar tu pedido. {loadError.message}</StaleCartNotice>}

          <SavedItemsNotice className="mt-6 md:short:mt-4" />

          <OrderItems cart={order} title="Resumen del pedido" />

          {/* Es cierto: el carrito se guarda por usuario. Es justamente lo que el MVP sí hace. */}
          <p className={`${noteClassName} text-sm text-scaps-text-secondary`}>Tu pedido queda guardado en tu cuenta.</p>

          {purchaseError && (
            <div className="mt-4">
              <LineNotice alert>No pudimos simular la compra. {sentence(purchaseError)}</LineNotice>
            </div>
          )}
          <SlowNotice className="mt-4" />

          <OrderActions busy={busy} onPurchase={() => void simulate(order)} />
        </div>
      ) : (
        <>
          {/* El esqueleto no se anuncia: mientras tanto, la pantalla igual tiene título. */}
          <h1 className="sr-only">Tu pedido</h1>
          <OrderSkeleton />
          <SlowNotice className="mx-auto mt-4 w-full max-w-130 text-center" />
        </>
      )}
    </main>
  );
}
