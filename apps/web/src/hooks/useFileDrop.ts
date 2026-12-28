import { useEffect, useState, type DragEvent as ReactDragEvent } from 'react';

const hasFiles = ({ dataTransfer }: Pick<DragEvent, 'dataTransfer'>) => dataTransfer?.types.includes('Files') ?? false;

/** Soltar archivos sobre un elemento: `handlers` va en él, y `over` dice si hay algo por soltarse encima. */
export function useFileDrop(onFiles: (files: File[]) => void, disabled = false) {
  const [over, setOver] = useState(false);

  // Fuera de lugar no hacen nada: el navegador abriría el archivo en vez de la pantalla, y lo editado se perdería.
  useEffect(() => {
    function ignore(event: DragEvent) {
      if (!hasFiles(event) || event.defaultPrevented) return;
      event.preventDefault();
      if (event.dataTransfer) event.dataTransfer.dropEffect = 'none';
    }
    window.addEventListener('dragover', ignore);
    window.addEventListener('drop', ignore);
    return () => {
      window.removeEventListener('dragover', ignore);
      window.removeEventListener('drop', ignore);
    };
  }, []);

  return {
    over: over && !disabled,
    handlers: {
      onDragOver(event: ReactDragEvent) {
        if (disabled || !hasFiles(event.nativeEvent)) return;
        event.preventDefault();
        setOver(true);
      },
      onDragLeave(event: ReactDragEvent) {
        // Pasar a un hijo también avisa, pero no es salir.
        if (!(event.relatedTarget instanceof Node && event.currentTarget.contains(event.relatedTarget))) setOver(false);
      },
      onDrop(event: ReactDragEvent) {
        setOver(false);
        if (disabled || !hasFiles(event.nativeEvent)) return;
        event.preventDefault();
        const files = Array.from(event.dataTransfer.files);
        if (files.length > 0) onFiles(files);
      },
    },
  };
}
