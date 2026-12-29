import type { ReactNode } from 'react';
import { actionLinkClassName, noticeBoxClassName } from '@/components/ui/text-styles';
import { useCartStore } from '@/stores/cart-store';

/** Volver a pedir el carrito falló y el anterior quedó a la vista: qué pasó, y Reintentar. */
export default function StaleCartNotice({ children }: { children: ReactNode }) {
  return (
    <div role="alert" className={`mt-6 flex flex-wrap items-center gap-x-3 gap-y-1 ${noticeBoxClassName}`}>
      <span>{children}</span>
      <button type="button" onClick={() => void useCartStore.getState().load()} className={`cursor-pointer ${actionLinkClassName}`}>
        Reintentar
      </button>
    </div>
  );
}
