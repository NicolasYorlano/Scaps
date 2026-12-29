import type { ComponentProps } from 'react';

type Props = ComponentProps<'textarea'> & { value: string };

/** Área de texto que crece con lo escrito: siempre se lee entero, sin una barra de scroll adentro. */
export default function GrowingTextarea({ className = '', ...textarea }: Props) {
  return (
    // La columna no crece con una palabra larguísima: la corta.
    <div className="grid grid-cols-[minmax(0,1fr)]">
      {/* Una copia invisible del texto, en el mismo lugar, es la que da el alto. */}
      <div aria-hidden="true" className={`invisible wrap-break-word whitespace-pre-wrap [grid-area:1/1] ${className}`}>
        {textarea.value}{' '}
      </div>
      <textarea {...textarea} className={`resize-none overflow-hidden [grid-area:1/1] ${className}`} />
    </div>
  );
}
