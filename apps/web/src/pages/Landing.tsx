import { useEffect } from 'react';
import { Link } from 'react-router';
import { buttonClassName } from '@/components/ui/button';
import FeaturedInfo from '@/components/landing/FeaturedInfo';
import Stage from '@/components/landing/Stage';
import { preloadViewer } from '@/components/viewer/load-viewer';
import { useApiQuery } from '@/hooks/useApi';
import type { ProductDetail } from '@/types/product';

// La landing ocupa justo la pantalla debajo del navbar (72 px + 1 px de borde, ver Navbar.tsx):
// el footer queda abajo del pliegue y aparece recién al scrollear. svh: sin las barras del navegador del celular.
// overflow-clip: la escena es más grande que su renglón y no puede asomar sobre el navbar ni dar scroll horizontal.
const mainClassName =
  'flex min-h-[calc(100svh-4.5rem-1px)] flex-col overflow-clip bg-scaps-canvas px-6 py-6 max-md:portrait:justify-center lg:px-12 lg:py-12';

// Mismo ancho máximo que el navbar y el footer. Apilados: título, gorra y cartel; apaisada y baja, el texto va al costado.
// En un celular vertical sobra alto: el conjunto tiene tope y queda centrado (el justify-center de main).
// grid y no flex: en un flex de alto indefinido, las unidades cqh del renglón de la gorra miden cero.
const contentClassName =
  'relative mx-auto grid w-full max-w-page flex-1 grid-cols-1 grid-rows-[auto_minmax(12rem,1fr)_auto] gap-4 max-md:portrait:max-h-[calc(105vw_+_15rem)] landscape:short:grid-cols-[minmax(0,2fr)_minmax(17rem,1fr)] landscape:short:grid-rows-[1fr_auto_auto_1fr] landscape:short:gap-x-8 landscape:short:gap-y-3 lg:landscape:short:gap-y-5';

// Con mouse deja pasar el arrastre al visor, que sigue por detrás; con el dedo, de acá se agarra la página para scrollear.
// La sombra lo mantiene legible cuando la gorra, girada, pasa por detrás.
const headlineClassName =
  'relative z-10 text-center font-display text-[clamp(1.5rem,7.6vw,1.875rem)] leading-[1.1] font-semibold text-balance text-scaps-text text-shadow-[0_0_12px_rgb(0_0_0/0.6)] md:text-[2.375rem] pointer-fine:pointer-events-none landscape:short:col-start-2 landscape:short:row-start-2 landscape:short:text-left landscape:short:text-2xl lg:landscape:short:text-[2rem]';

// Se queda con el alto que sobra. --above: lo que hay, como mínimo, entre el navbar y este renglón.
// --orbit: el lado más grande con el que la gorra, girada para cualquier lado, no llega al navbar.
// Sale de lo que ocupa vista desde abajo: 0,49 del lado desde el centro del visor, medido con los modelos del catálogo.
const stageClassName =
  '@container-size relative [--above:4rem] [--edge:1.5rem] [--orbit:calc(105cqh_+_1.05_*_var(--above))] max-md:portrait:[--orbit:min(94cqh_+_1.62_*_var(--above),105cqh_+_1.05_*_var(--above))] md:[--above:5rem] lg:[--above:6.5rem] landscape:short:col-start-1 landscape:short:row-span-4 landscape:short:row-start-1 landscape:short:[--above:1.5rem] landscape:short:[--edge:0rem] lg:landscape:short:[--above:3rem]';

export default function Landing() {
  // keep: al volver a la landing el destacado aparece al instante, mientras se vuelve a pedir.
  const { data: product, loading } = useApiQuery<ProductDetail>('/products/featured', { keep: true });

  // El código del visor se pide ya, en paralelo con la API.
  useEffect(preloadViewer, []);

  return (
    <main className={mainClassName}>
      <div className={contentClassName}>
        {/* La marca ya está en el logo de la barra: el título de la página queda para lectores de pantalla. */}
        <h1 className="sr-only">Scaps</h1>
        <p className={headlineClassName}>Mirala en 3D antes de elegirla.</p>

        <div className={stageClassName}>
          <Stage product={product} loading={loading} />
        </div>

        <div className="relative z-10 flex flex-col items-center gap-3.5 landscape:short:col-start-2 landscape:short:row-start-3 landscape:short:items-start">
          {/* Alto reservado siempre: la gorra no salta cuando llega el destacado, ni si no hay. */}
          <div className="flex min-h-18 w-full flex-col items-center md:min-h-21 landscape:short:items-start">
            {product && <FeaturedInfo product={product} />}
          </div>
          {/* Siempre al catálogo: no cambia cuando contesta la API. A la ficha lleva el nombre del destacado.
              El botón de la app; con fondo propio, para leerse aunque la gorra pase por detrás. */}
          <Link
            to="/catalogo"
            className={`${buttonClassName('primary')} w-full shrink-0 bg-scaps-canvas md:w-auto landscape:short:w-full lg:landscape:short:w-auto`}
          >
            Ver catálogo
          </Link>
        </div>
      </div>
    </main>
  );
}
