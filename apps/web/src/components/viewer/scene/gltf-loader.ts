import { useEffect } from 'react';
import { useLoader } from '@react-three/fiber';
import { DRACOLoader, GLTFLoader } from 'three-stdlib';

// Servimos el decoder de Draco nosotros mismos (apps/web/public/draco) en vez
// de dejar que se baje del CDN de Google por defecto.
const dracoLoader = new DRACOLoader();
dracoLoader.setDecoderPath('/draco/');
// Se pide ya: baja mientras llega el modelo, no después.
dracoLoader.preload();

// Avance en bytes de cada descarga, por URL: sobrevive a que el visor se desmonte a mitad de carga.
// useProgress de drei no sirve para esto: cuenta archivos, y con un solo .glb marca 0 hasta el final.
const downloaded = new Map<string, number>();
const downloadListeners = new Map<string, (percent: number) => void>();

function trackDownload(url: string) {
  return (event: ProgressEvent) => {
    // Sin Content-Length no hay total contra el que medir.
    if (!event.lengthComputable) return;
    const percent = Math.round((event.loaded / event.total) * 100);
    downloaded.set(url, percent);
    downloadListeners.get(url)?.(percent);
  };
}

/** El modelo de un .glb. Suspende hasta tenerlo y queda en memoria: la próxima vez está al instante. */
export function useGltfScene(url: string) {
  // useLoader y no useGLTF de drei, que no deja pasar el avance de la descarga.
  const { scene } = useLoader(
    GLTFLoader,
    url,
    (loader) => {
      loader.setDRACOLoader(dracoLoader);
    },
    trackDownload(url),
  );
  return scene;
}

/** Avisa el avance de la descarga, de 0 a 100. */
export function useGltfProgress(url: string, onProgress?: (percent: number) => void) {
  useEffect(() => {
    if (!onProgress) return;
    // Una descarga que ya venía en curso: se arranca con lo que lleva.
    const known = downloaded.get(url);
    if (known !== undefined) onProgress(known);

    downloadListeners.set(url, onProgress);
    return () => {
      if (downloadListeners.get(url) === onProgress) downloadListeners.delete(url);
    };
  }, [url, onProgress]);
}

/** Lo saca de la memoria: la próxima vez se pide de nuevo. */
export function forgetGltf(url: string) {
  useLoader.clear(GLTFLoader, url);
  downloaded.delete(url);
}
