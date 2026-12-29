import type { ReactNode } from 'react';
import { buttonClassName } from './button';
import Spinner from './Spinner';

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

/** Botón de envío de un formulario que espera a la API. */
export default function SubmitButton({loading, loadingLabel, disabled = false, filled = false, children}: Props) {
  const off = disabled && !loading;
  const tone = off ? 'off' : filled ? 'edit' : 'primary';

  return (
    // aria-disabled y no disabled: un botón deshabilitado suelta el foco.
    // Quien ignora el envío mientras carga o sin nada para enviar es el formulario.
    <button
      type="submit"
      aria-disabled={loading || disabled}
      className={`${buttonClassName(tone)} gap-2 ${loading ? 'cursor-progress' : off ? 'cursor-not-allowed' : ''}`}
    >
      {loading && <Spinner />}
      {loading ? loadingLabel : children}
    </button>
  );
}
