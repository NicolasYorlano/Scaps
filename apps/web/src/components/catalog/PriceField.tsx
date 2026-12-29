import { useLayoutEffect, useRef } from 'react';
import { fieldBoxClassName } from './toolbar-styles';
import { cleanPrice } from '@/lib/catalog/catalog-filters';
import { formatThousands } from '@/lib/format';

/** Dónde queda el cursor en el precio con puntos, después de `digits` dígitos. */
function caretAfter(formatted: string, digits: number): number {
  let seen = 0;
  for (let i = 0; i < formatted.length; i++) {
    if (seen === digits) return i;
    if (formatted[i] !== '.') seen++;
  }
  return formatted.length;
}

type Props = {
  id: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
  invalid: boolean;
  /** El texto del error, que está afuera: es uno solo para los dos precios. */
  errorId: string;
};

/** Un tope de precio, con los puntos de los miles mientras se escribe. */
export default function PriceField({ id, label, value, onChange, invalid, errorId }: Props) {
  const inputRef = useRef<HTMLInputElement>(null);
  // Dígitos a la izquierda del cursor al escribir: los puntos se reacomodan y el cursor vuelve ahí.
  const caretDigits = useRef<number | null>(null);

  useLayoutEffect(() => {
    const input = inputRef.current;
    if (!input || caretDigits.current === null) return;
    const position = caretAfter(input.value, caretDigits.current);
    input.setSelectionRange(position, position);
    caretDigits.current = null;
  });

  return (
    <label
      htmlFor={id}
      className={`${fieldBoxClassName} gap-2 px-3.5 ${invalid ? 'border-scaps-error' : 'border-scaps-border-input'}`}
    >
      <span className="shrink-0 text-scaps-text-muted">{label}</span>
      <span aria-hidden="true" className="ml-auto text-scaps-text-muted">
        $
      </span>
      {/* type="text": un type="number" acepta signos y la "e", y trae flechitas. */}
      <input
        ref={inputRef}
        id={id}
        type="text"
        inputMode="numeric"
        autoComplete="off"
        value={formatThousands(value)}
        onChange={(e) => {
          const typed = e.target.value;
          const caret = e.target.selectionStart ?? typed.length;
          caretDigits.current = typed.slice(0, caret).replace(/\D/g, '').length;
          onChange(cleanPrice(typed));
        }}
        aria-invalid={invalid ? true : undefined}
        aria-describedby={invalid ? errorId : undefined}
        className="w-24 min-w-0 bg-transparent text-scaps-text tabular-nums outline-none md:w-20 md:max-lg:w-18"
      />
    </label>
  );
}
