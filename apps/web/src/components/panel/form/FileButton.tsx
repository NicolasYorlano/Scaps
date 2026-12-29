import { useRef, type ChangeEvent, type ReactNode } from 'react';
import { buttonClassName } from '@/components/ui/button';

type Props = {
  id: string;
  /** Qué deja elegir la ventana de archivos. */
  accept: string;
  multiple?: boolean;
  /** Lo elegido, sin validar. */
  onFiles: (files: File[]) => void;
  /** No se puede agregar ninguno: se ve apagado y conserva el foco. */
  off?: boolean;
  describedBy?: string;
  className?: string;
  children: ReactNode;
};

/** Botón que abre la ventana para elegir archivos. Con texto propio: el del navegador cambia según su idioma. */
export default function FileButton({id, accept, multiple = false, onFiles, off = false, describedBy, className = '', children}: Props) {
  const inputRef = useRef<HTMLInputElement>(null);

  function handleChange(e: ChangeEvent<HTMLInputElement>) {
    const files = Array.from(e.target.files ?? []);
    // Vacío después de cada elección: así se puede volver a elegir el mismo archivo.
    e.target.value = '';
    if (files.length > 0) onFiles(files);
  }

  return (
    <>
      <button
        id={id}
        type="button"
        aria-disabled={off || undefined}
        aria-describedby={describedBy}
        onClick={() => {
          if (!off) inputRef.current?.click();
        }}
        className={`${buttonClassName(off ? 'off' : 'editOutline', 'xs')} ${off ? 'cursor-not-allowed' : ''} ${className}`}
      >
        {children}
      </button>
      <input ref={inputRef} type="file" hidden accept={accept} multiple={multiple} onChange={handleChange} />
    </>
  );
}
