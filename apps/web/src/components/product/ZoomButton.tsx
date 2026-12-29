import { useSwipe } from '@/hooks/product/useSwipe';

/** Toda la foto grande es un botón: un clic la amplía y, con el dedo, deslizar pasa a la de al lado. */
export default function ZoomButton({onZoom, onSwipe}: {onZoom: () => void; onSwipe: (step: 1 | -1) => void}) {
  const swipe = useSwipe(onSwipe);

  return (
    <button
      type="button"
      aria-label="Ampliar foto"
      {...swipe.handlers}
      onClick={() => {
        if (!swipe.wasSwipe()) onZoom();
      }}
      className="absolute inset-0 cursor-zoom-in touch-pan-y rounded-scaps focus-visible:-outline-offset-2 focus-visible:outline-scaps-page"
    />
  );
}
