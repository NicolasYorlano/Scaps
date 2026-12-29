import { lazy, Suspense, useState, type ComponentProps } from 'react';
import ErrorBoundary from '@/components/ui/ErrorBoundary';
import { loadViewer } from './load-viewer';
import type ModelViewer from './ModelViewer';

// Uno para toda la visita: después de la primera vez, el visor abre sin esperar al archivo.
let LoadedViewer = lazy(loadViewer);

type Props = Omit<ComponentProps<typeof ModelViewer>, 'onError'> & {
  /** Falló el modelo, o el archivo con el código del visor. */
  onFail: (reason: 'model' | 'viewer') => void;
};

/** El visor 3D, que se baja recién al dibujarlo. Mientras tanto no muestra nada: la espera la dice cada pantalla. */
export default function LazyModelViewer({ onFail, ...viewer }: Props) {
  const [Viewer] = useState(() => LoadedViewer);

  return (
    // Si el archivo del visor no llega, el error no desmonta la app.
    <ErrorBoundary
      onError={() => {
        // Uno nuevo para la próxima: este se queda con el error y ni intenta pedir el archivo otra vez.
        LoadedViewer = lazy(loadViewer);
        onFail('viewer');
      }}
    >
      <Suspense fallback={null}>
        <Viewer {...viewer} onError={() => onFail('model')} />
      </Suspense>
    </ErrorBoundary>
  );
}
