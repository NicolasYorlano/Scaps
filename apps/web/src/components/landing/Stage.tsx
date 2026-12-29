import { useCallback, useState, type CSSProperties } from 'react';
import { preload } from 'react-dom';
import PlateNotes from './PlateNotes';
import StageScenery from './StageScenery';
import StillImage from './StillImage';
import { SLOW_SERVER_MESSAGE } from '@/components/layout/SlowServerNotice';
import LazyModelViewer from '@/components/viewer/LazyModelViewer';
import { VIEWER_STATUS } from '@/components/viewer/viewer-texts';
import { useRotateHint } from '@/hooks/viewer/useRotateHint';
import { supportsWebGL } from '@/lib/webgl';
import { useRequestStore } from '@/stores/request-store';
import type { GalleryImage, ProductDetail } from '@/types/product';

// Fallback del contrato: sin destacado o con la API caída, la landing nunca queda vacía.
// Va en public/ y no viene de la API, así se ve aunque el backend esté caído.
const HERO_IMAGE = {
  url: '/images/hero-gorra.webp',
  alt: 'Gorra Scaps vista de tres cuartos',
} satisfies Pick<GalleryImage, 'url' | 'alt'>;

// La pose de la vidriera: más baja que la de las fotos, a la altura desde la que se ve el plato.
const STAGE_ANGLE = { azimuth: 38, elevation: 11.6 };

// La escena es un cuadrado: el piso, el plato y las otras gorras van en % de su lado (--s).
// --s, en orden: que entre de alto, que girada no llegue al navbar y que no pase del ancho de la pantalla.
const SCENE_STYLE = { '--s': 'min(148cqh, var(--orbit), calc(99cqw + 3rem))' } as CSSProperties;
// Corrida a la derecha lo justo para que el plato, que no está en el medio de la escena, quede centrado con el título.
// El plato apoya en el borde de abajo del renglón; en un celular vertical, un poco más abajo que el centro.
const sceneClassName =
  'absolute left-[calc(50%_+_0.042_*_var(--s))] top-[calc(100%_-_0.975_*_var(--s))] aspect-square w-(--s) -translate-x-1/2 max-md:portrait:top-[min(calc(58%_-_0.6375_*_var(--s)),calc(100%_-_0.975_*_var(--s)))]';

type Props = {
  product: ProductDetail | null;
  loading: boolean;
};

/** La vidriera: la gorra destacada en 3D sobre el plato, con las otras tres detrás. Si no se puede ver en 3D, su foto. */
export default function Stage({ product, loading }: Props) {
  const isSlow = useRequestStore((state) => state.isSlow);
  // Cómo le fue al modelo, y de qué destacado: si la API devuelve otro, arranca de cero.
  const [model, setModel] = useState<{ slug: string; state: 'ready' | 'failed' } | null>(null);
  // Avance de la descarga, de 0 a 100: null hasta saber el tamaño.
  const [progress, setProgress] = useState<number | null>(null);
  const [fallbackFailed, setFallbackFailed] = useState(false);
  const hint = useRotateHint();

  const slug = product?.slug ?? null;
  const modelState = slug !== null && model?.slug === slug ? model.state : 'loading';

  // Estables (useCallback): ModelViewer vuelve a llamar a onReady si cambia.
  const handleReady = useCallback(() => {
    if (slug !== null) setModel({ slug, state: 'ready' });
  }, [slug]);
  const handleFailed = useCallback(() => {
    if (slug !== null) setModel({ slug, state: 'failed' });
  }, [slug]);

  // Sin WebGL no se bajan el visor ni el modelo: va directo a la foto.
  const showPhoto = product !== null && (modelState === 'failed' || !supportsWebGL());
  const ready = product !== null && !showPhoto && modelState === 'ready';
  // Esperando al modelo: plato vacío con spinner. Sin gorra fija: la destacada puede ser cualquiera.
  const loadingModel = product !== null && !showPhoto && !ready;
  // La ayuda se va cuando ya giraron la gorra; con el foco del teclado en el visor, se queda.
  const showHint = ready && (!hint.rotated || hint.viewerFocused);

  // El .glb se pide apenas se conoce, en paralelo con el visor: el loader de three reusa esa descarga.
  if (loadingModel) {
    preload(product.glb_url, { as: 'fetch', crossOrigin: 'anonymous' });
  }

  const main = product?.imagenes.find((img) => img.es_principal) ?? product?.imagenes[0];

  return (
    <>
      {product !== null && showPhoto ? (
        // El .glb no cargó: la foto principal, que ya vino en la respuesta.
        // También si el visor no llega o no hay WebGL.
        <StillImage image={main ?? HERO_IMAGE} />
      ) : (
        <div style={SCENE_STYLE} className={sceneClassName}>
          <StageScenery featuredSlug={slug} viewerFocused={hint.viewerFocused} />

          {/* 404 (no hay destacado) o el pedido falló. */}
          {product === null && !loading && !fallbackFailed && (
            <img
              src={HERO_IMAGE.url}
              alt={HERO_IMAGE.alt}
              onError={() => setFallbackFailed(true)}
              className="pointer-events-none absolute inset-0 h-full w-full object-contain transition-opacity duration-300 starting:opacity-0"
            />
          )}

          {product !== null && (
            // Carga invisible, como en la ficha: el avance se lee en el borde del plato.
            // El dedo sobre el visor rota la gorra; la página se scrollea desde afuera.
            // Canvas más grande que la escena, compensado con el margin: uno justo corta la gorra en el aire al girarla.
            <div
              key={product.slug}
              inert={!ready}
              {...hint.handlers}
              className={`absolute top-[-15.4%] left-[-17.7%] h-[134.5%] w-[134.5%] cursor-grab transition-opacity duration-300 active:cursor-grabbing motion-reduce:transition-none ${ready ? '' : 'pointer-events-none opacity-0'}`}
            >
              {/* Sin contorno propio: el foco se marca en el plato. */}
              <LazyModelViewer
                url={product.glb_url}
                label={`Modelo 3D de ${product.nombre}`}
                className="outline-none"
                angle={STAGE_ANGLE}
                margin={1.29}
                onProgress={setProgress}
                onReady={handleReady}
                onFail={handleFailed}
              />
            </div>
          )}

          <PlateNotes
            loading={loading}
            loadingModel={loadingModel}
            progress={progress}
            showHint={showHint}
            viewerFocused={hint.viewerFocused}
          />
        </div>
      )}

      {/* Para lectores de pantalla: qué se está esperando y cuándo queda listo el 3D. */}
      <p role="status" className="sr-only">
        {loading
          ? isSlow
            ? SLOW_SERVER_MESSAGE
            : 'Cargando producto destacado…'
          : VIEWER_STATUS[ready ? '3d' : loadingModel ? 'loading' : 'closed']}
      </p>
    </>
  );
}
