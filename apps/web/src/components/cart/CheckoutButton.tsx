import type { ComponentProps } from 'react';
import { buttonClassName, buttonShapeClassName } from '@/components/ui/button';
import Spinner from '@/components/ui/Spinner';

/** Lo que reciben el resumen y la barra del celular, los dos lugares donde está este botón. */
export type CheckoutProps = {
  total: string;
  /** Hay un cambio viajando: los números todavía no son los finales. */
  updating: boolean;
  /** Por qué no se puede finalizar (alguna línea se pasa del stock), o null. */
  reason: string | null;
  /** Se tocó Finalizar compra con cambios viajando: espera a que terminen. */
  finishing: boolean;
  onCheckout: () => void;
};

type ButtonProps = Omit<ComponentProps<'button'>, 'type' | 'onClick' | 'children'>;

type Props = ButtonProps & Pick<CheckoutProps, 'finishing' | 'onCheckout'> & {
  /** No se puede finalizar: se ve apagado y no hace nada. */
  blocked: boolean;
};

// El resumen y la barra ya tienen el fondo del hover de los otros botones: acá el hover aclara el borde y el fondo.
const readyClassName = `${buttonShapeClassName()} border-scaps-border-primary text-scaps-text-on-primary hover:border-scaps-text hover:bg-scaps-text/10`;

/** Finalizar compra. */
export default function CheckoutButton({ blocked, finishing, onCheckout, className = '', ...button }: Props) {
  return (
    // aria-disabled y no disabled: con el foco, un lector de pantalla lee el motivo.
    <button
      {...button}
      type="button"
      aria-disabled={blocked}
      aria-busy={finishing}
      onClick={() => {
        if (!blocked) onCheckout();
      }}
      className={`${blocked ? buttonClassName('off') : readyClassName} gap-2 ${blocked ? 'cursor-not-allowed' : finishing ? 'cursor-progress' : ''} ${className}`}
    >
      {finishing && <Spinner />}
      Finalizar compra
    </button>
  );
}
