import type { ReactNode } from 'react';
import ReceiptIcon from '@/components/icons/ReceiptIcon';

/** El título de /pedido: recibe el foco al llegar y con la compra hecha. */
export const ORDER_TITLE_ID = 'order-title';

const rowClassName = 'md:short:flex md:short:items-center md:short:gap-3';

/** El encabezado de la card: el ícono, el título y una línea que lo explica. */
export default function OrderHeader({ title, children }: { title: string; children: ReactNode }) {
  return (
    <>
      <div className={rowClassName}>
        {/* 44 px, como el ícono del resultado de pago de la guía. */}
        <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-scaps-border-input text-scaps-text">
          <ReceiptIcon className="h-5 w-5" />
        </span>
        {/* tabIndex -1: recibe el foco al llegar, así un lector de pantalla lo anuncia primero. */}
        <h1 id={ORDER_TITLE_ID} tabIndex={-1} className="mt-5 font-display text-heading text-balance text-scaps-text outline-none md:short:mt-0">
          {title}
        </h1>
      </div>
      <p className="mt-3 text-sm leading-relaxed text-scaps-text-secondary">{children}</p>
    </>
  );
}

export function OrderHeaderSkeleton() {
  return (
    <>
      <div className={rowClassName}>
        <div className="h-11 w-11 shrink-0 rounded-full bg-scaps-placeholder" />
        {/* Debajo de 371 px el título ocupa dos renglones. */}
        <div className="mt-5 flex h-lh items-center font-display text-heading max-[370px]:h-[2lh] md:short:mt-0 md:short:flex-1">
          <div className="h-6 w-3/4 rounded-full bg-scaps-placeholder" />
        </div>
      </div>
      {/* La línea del demo: dos renglones en el celular, uno desde sm. */}
      <div className="mt-3 flex h-[2lh] flex-col justify-around text-sm leading-relaxed sm:h-lh">
        <div className="h-3 rounded-full bg-scaps-placeholder" />
        <div className="h-3 w-2/3 rounded-full bg-scaps-placeholder sm:hidden" />
      </div>
    </>
  );
}
