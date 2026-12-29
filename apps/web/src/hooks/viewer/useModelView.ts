import { useCallback, useState } from 'react';
import { supportsWebGL } from '@/lib/webgl';

/** Por qué no se pudo abrir el 3D: el modelo, el código del visor o el navegador. */
export type ViewerFailure = 'model' | 'viewer' | 'webgl';

type State = { view: 'closed' | 'loading' | '3d'; failure: ViewerFailure | null };

const CLOSED: State = { view: 'closed', failure: null };

// Sin WebGL no tiene sentido bajar nada.
const opening = (): State => (supportsWebGL() ? { view: 'loading', failure: null } : { view: 'closed', failure: 'webgl' });

/**
 * Un modelo que se abre y se cierra: en qué está (`view`), por qué no se pudo abrir (`failure`) y el avance
 * de la descarga, null hasta que el servidor informa el tamaño. Los `handlers` van en LazyModelViewer.
 */
export function useModelView(startOpen = false) {
  const [{ view, failure }, setState] = useState<State>(() => (startOpen ? opening() : CLOSED));
  const [progress, setProgress] = useState<number | null>(null);

  const open = useCallback(() => {
    setProgress(null);
    setState(opening());
  }, []);

  const close = useCallback(() => setState(CLOSED), []);

  // Estable (useCallback): ModelViewer la vuelve a llamar si cambia.
  const onReady = useCallback(() => {
    // Si lo cerraron mientras cargaba, queda cerrado.
    setState((current) => (current.view === 'loading' ? { view: '3d', failure: null } : current));
  }, []);

  const onFail = useCallback((reason: ViewerFailure) => setState({ view: 'closed', failure: reason }), []);

  return { view, failure, progress, open, close, handlers: { onProgress: setProgress, onReady, onFail } };
}

export type ModelView = ReturnType<typeof useModelView>;
