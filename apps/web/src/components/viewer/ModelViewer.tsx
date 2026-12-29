import { Suspense, useEffect } from 'react';
import { Canvas } from '@react-three/fiber';
import { OrbitControls } from '@react-three/drei';
import { MathUtils, WebGLRenderer } from 'three';
import ErrorBoundary from '@/components/ui/ErrorBoundary';
import CapModel from '@/components/viewer/scene/CapModel';
import InteriorFill from '@/components/viewer/scene/InteriorFill';
import Studio from '@/components/viewer/scene/Studio';
import { forgetGltf, useGltfProgress } from '@/components/viewer/scene/gltf-loader';
import { useKeyboardRotation } from '@/components/viewer/scene/useKeyboardRotation';

/** Desde dónde mira la cámara, en grados. azimuth 0: la visera de frente. elevation: sobre el horizonte. */
interface ViewAngle {
  azimuth: number;
  elevation: number;
}

// La receta de las fotos de producto (docs/glb/URLs_R2.md): con la misma, el 3D abre igual a la portada.
const FOV = 30;
// En radios del modelo, que se escala a una esfera de radio 1.
const DISTANCE = 3.6;
const COVER_ANGLE: ViewAngle = { azimuth: 45, elevation: 20 };

function cameraPosition({ azimuth, elevation }: ViewAngle, distance: number): [number, number, number] {
  const az = MathUtils.degToRad(azimuth);
  const el = MathUtils.degToRad(elevation);
  return [distance * Math.cos(el) * Math.sin(az), distance * Math.sin(el), distance * Math.cos(el) * Math.cos(az)];
}

// Se monta recién cuando el Suspense resuelve: ahí el modelo ya está en la escena.
function Ready({ onReady }: { onReady?: () => void }) {
  useEffect(() => {
    onReady?.();
  }, [onReady]);
  return null;
}

type Props = {
  /** URL del archivo .glb a mostrar */
  url: string;
  /** El Canvas ocupa 100% de ancho/alto: el contenedor donde se use ModelViewer necesita una altura definida, o el canvas mide cero y no se ve nada (sin error en consola). */
  className?: string;
  /** Cómo lo nombra un lector de pantalla, por ejemplo "Modelo 3D de Gorra Trucker". */
  label?: string;
  /** Avance de la descarga del .glb, de 0 a 100. Pasarla estable. Sin tamaño informado por el servidor, no se llama. */
  onProgress?: (percent: number) => void;
  /** Se llama si el .glb no puede cargarse, para que cada pantalla decida qué mostrar en su lugar */
  onError?: (error: Error) => void;
  /** Se llama cuando el modelo ya se ve. Pasarla estable (useCallback): si cambia, se vuelve a llamar. */
  onReady?: () => void;
  /** Desde dónde abre la cámara. Por defecto, el ángulo de la foto de portada. */
  angle?: ViewAngle;
  /** Aire alrededor del modelo: 1 es el encuadre de las fotos de producto; más grande lo aleja. */
  margin?: number;
};

/** El visor 3D. Trae three, que pesa bastante: se usa con LazyModelViewer, que lo baja aparte. */
export default function ModelViewer({url, className, label = 'Modelo 3D', onProgress, onError, onReady, angle = COVER_ANGLE, margin = 1}: Props) {
  const { controlsRef, handleKeyDown, handleDragStart } = useKeyboardRotation();
  useGltfProgress(url, onProgress);

  // Un archivo elegido en el panel (blob:) no se vuelve a abrir: al irse, su modelo sale de la memoria.
  useEffect(() => {
    if (!url.startsWith('blob:')) return;
    return () => forgetGltf(url);
  }, [url]);

  return (
    <div
      role="img"
      aria-label={`${label}. Usá las flechas para rotarlo.`}
      tabIndex={0}
      onKeyDown={handleKeyDown}
      className={className}
      style={{ width: '100%', height: '100%' }}
    >
      {/* Afuera del Canvas: R3F relanza hacia el árbol de React cualquier error de la escena. */}
      <ErrorBoundary
        key={url}
        onError={(error) => {
          // El fallo queda cacheado: sin esto, reintentar falla al instante sin volver a pedir el .glb.
          forgetGltf(url);
          onError?.(error);
        }}
      >
        <Canvas
          frameloop="demand"
          // Si el navegador no entrega WebGL, R3F pierde el error en una promesa: acá se avisa.
          gl={(defaults) => {
            try {
              return new WebGLRenderer(defaults);
            } catch (error) {
              onError?.(error as Error);
              throw error;
            }
          }}
          camera={{ position: cameraPosition(angle, DISTANCE * margin), fov: FOV, near: 0.1, far: 100 }}
        >
          <Studio onContextLost={() => onError?.(new Error('WebGL context lost'))} />
          <Suspense fallback={null}>
            <CapModel url={url} />
            <InteriorFill url={url} />
            <Ready onReady={onReady} />
          </Suspense>
          <OrbitControls ref={controlsRef} makeDefault enableZoom={false} enablePan={false} onStart={handleDragStart} />
        </Canvas>
      </ErrorBoundary>
    </div>
  );
}
