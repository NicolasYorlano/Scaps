import type { ReactNode } from 'react';

type Props = {
  loading: boolean;
  /** Texto mientras el pedido está en curso, por ejemplo "Ingresando…". */
  loadingLabel: string;
  /** No hay nada para enviar (Cambiar stock, con el mismo total): se ve apagado. */
  disabled?: boolean;
  /** Lleno y en verde: lo principal de una pantalla o un diálogo del panel. */
  filled?: boolean;
  children: ReactNode;
};

// Los colores van por separado: con los dos juegos en la misma lista, cuál gana depende del CSS.
const enabledClassName = 'border-scaps-border-primary text-scaps-text-on-primary hover:bg-scaps-card-highlight';
const filledClassName =
  'border-scaps-edit bg-scaps-edit text-scaps-page hover:border-scaps-edit/85 hover:bg-scaps-edit/85';
const disabledClassName = 'cursor-not-allowed border-scaps-border text-scaps-text-annotation';

/** Botón de envío de un formulario que espera a la API. */
export default function SubmitButton({loading, loadingLabel, disabled = false, filled = false, children}: Props) {
  const off = disabled && !loading;
  const colorClassName = off ? disabledClassName : filled ? filledClassName : enabledClassName;

  return (
    // aria-disabled y no disabled: un botón deshabilitado suelta el foco.
    // Quien ignora el envío mientras carga o sin nada para enviar es el formulario.
    <button
      type="submit"
      aria-disabled={loading || disabled}
      className={`flex h-12 items-center justify-center gap-2 rounded-scaps border px-6 text-sm font-medium transition-colors ${colorClassName} ${loading ? 'cursor-progress' : ''}`}
    >
      {loading && (
        <span
          aria-hidden="true"
          className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-current/30 border-t-current motion-reduce:animate-none"
        />
      )}
      {loading ? loadingLabel : children}
    </button>
  );
}
