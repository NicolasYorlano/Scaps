import { Link } from 'react-router';
import { buttonClassName } from '@/components/ui/button';
import Spinner from '@/components/ui/Spinner';
import { quietLinkClassName } from '@/components/ui/text-styles';

// Una debajo de la otra en el celular, a todo el ancho; desde sm, lado a lado.
const rowClassName = 'mt-8 flex flex-col gap-3 sm:flex-row md:short:mt-5';

type Props = {
  /** La compra está viajando. */
  busy: boolean;
  onPurchase: () => void;
};

/** Al pie del pedido: Simular compra, Volver al carrito y Volver al catálogo. */
export default function OrderActions({ busy, onPurchase }: Props) {
  return (
    <>
      <div className={rowClassName}>
        {/* aria-disabled y no disabled, como SubmitButton: el botón conserva el foco mientras viaja. */}
        <button
          type="button"
          aria-disabled={busy}
          aria-busy={busy}
          onClick={onPurchase}
          className={`${buttonClassName('primary')} gap-2 sm:flex-1 ${busy ? 'cursor-progress' : ''}`}
        >
          {busy && <Spinner />}
          {busy ? 'Simulando la compra…' : 'Simular compra'}
        </button>
        {/* Con la compra viajando las otras dos salidas esperan: irse a mitad dejaría el final sin ver. */}
        <Link
          to="/carrito"
          aria-disabled={busy || undefined}
          tabIndex={busy ? -1 : undefined}
          className={`${buttonClassName('secondary')} sm:flex-1 ${busy ? 'pointer-events-none opacity-50' : ''}`}
        >
          Volver al carrito
        </Link>
      </div>
      <p className="mt-4 flex justify-center text-sm">
        <Link
          to="/catalogo"
          aria-disabled={busy || undefined}
          tabIndex={busy ? -1 : undefined}
          className={`${quietLinkClassName} ${busy ? 'pointer-events-none opacity-50' : ''}`}
        >
          Volver al catálogo
        </Link>
      </p>
    </>
  );
}

export function OrderActionsSkeleton() {
  return (
    <>
      <div className={rowClassName}>
        <div className="h-12 rounded-scaps bg-scaps-placeholder sm:flex-1" />
        <div className="h-12 rounded-scaps bg-scaps-placeholder sm:flex-1" />
      </div>
      <div className="mt-4 flex h-lh items-center justify-center text-sm">
        <div className="h-3 w-32 rounded-full bg-scaps-placeholder" />
      </div>
    </>
  );
}
