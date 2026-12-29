// Los tres lugares de atrás. Cada uno tiene su gorra; si esa es la destacada, lo ocupa la Danlyvostok.
// Son renders del visor con el modelo girado para mirar al centro desde ese lugar.
// El max() las arrima cuando el renglón es angosto. --edge: cuánto puede pasar del renglón la de la derecha.
const BACKGROUND_SPOTS = [
  {
    far: true,
    style: { left: 'max(-6.7%, calc(0.458 * var(--s) - 50cqw))', bottom: '36.5%' },
    cap: { slug: 'cap-vanarsdale', src: '/images/fondo-vanarsdale.webp', size: [489, 435], width: '19%' },
    standIn: { src: '/images/fondo-danlyvostok-lejos.webp', size: [446, 385], width: '17.3%' },
  },
  {
    far: false,
    style: { left: 'max(-35.7%, calc(0.458 * var(--s) - 50cqw - 1.5rem))', bottom: '26.9%' },
    cap: { slug: 'cap-filipmatlak-oliva', src: '/images/fondo-oliva.webp', size: [599, 445], width: '31%' },
    standIn: { src: '/images/fondo-danlyvostok-izquierda.webp', size: [564, 403], width: '29.2%' },
  },
  {
    far: false,
    style: { right: 'max(-27.3%, calc(0.542 * var(--s) - 50cqw - var(--edge)))', bottom: '26.9%' },
    cap: { slug: 'cap-filipmatlak-negra', src: '/images/fondo-negra.webp', size: [629, 515], width: '31%' },
    standIn: { src: '/images/fondo-danlyvostok-derecha.webp', size: [607, 405], width: '29.9%' },
  },
];

type Props = {
  /** La destacada no se repite atrás. */
  featuredSlug: string | null;
  viewerFocused: boolean;
};

/** Lo que rodea a la gorra: la pared, el piso, las otras tres y el plato donde apoya. */
export default function StageScenery({ featuredSlug, viewerFocused }: Props) {
  return (
    <div aria-hidden="true" className="pointer-events-none absolute inset-0">
      {/* La pared con la luz detrás de la gorra, el piso y la línea donde se juntan. */}
      <div className="absolute inset-x-[-40%] top-[8%] h-[52%] bg-[radial-gradient(ellipse_47%_64%_at_47.7%_70%,var(--color-scaps-spotlight),transparent)]" />
      <div className="absolute inset-x-[-40%] top-[60%] h-[46%] bg-[radial-gradient(ellipse_47%_78%_at_47.7%_22%,color-mix(in_srgb,var(--color-scaps-spotlight)_45%,transparent),transparent)]" />
      <div className="absolute inset-x-[-40%] top-[60%] h-px bg-[linear-gradient(to_right,transparent,var(--color-scaps-border)_28%,var(--color-scaps-border)_72%,transparent)]" />

      {/* Apagadas y con menos color: acompañan sin sacarle el lugar a la destacada. */}
      {BACKGROUND_SPOTS.map((spot) => {
        // Si la gorra de este lugar es la destacada, acá va la Danlyvostok.
        const image = spot.cap.slug === featuredSlug ? spot.standIn : spot.cap;
        return (
          <div key={image.src} style={{ ...spot.style, width: image.width }} className="absolute">
            <div className="absolute inset-x-[-4%] bottom-[-7%] h-[20%] rounded-[50%] bg-[radial-gradient(ellipse_at_center,rgb(0_0_0/0.8),rgb(0_0_0/0.4)_40%,transparent_70%)] blur-xs" />
            <img
              src={image.src}
              alt=""
              width={image.size[0]}
              height={image.size[1]}
              fetchPriority="low"
              className={`relative block h-auto w-full saturate-[.55] ${spot.far ? 'blur-[0.6px] brightness-[.5]' : 'blur-[0.4px] brightness-[.6]'}`}
            />
          </div>
        );
      })}

      {/* El plato y su sombra. La gorra flota apenas arriba: girada para cualquier lado, no choca con el piso. */}
      <div className="absolute top-[81.5%] left-[10.8%] h-[9%] w-[70%] rounded-[50%] bg-[radial-gradient(ellipse_at_center,rgb(0_0_0/0.85),rgb(0_0_0/0.45)_38%,transparent_70%)] blur-[5px]" />
      <svg viewBox="0 0 100 100" className="absolute inset-0 h-full w-full overflow-visible fill-none">
        <ellipse cx="45.8" cy="84.7" rx="47" ry="11.5" vectorEffect="non-scaling-stroke" className="stroke-scaps-border" />
        {/* Con el foco del teclado en el visor, el anillo de foco es el plato. */}
        <ellipse
          cx="45.8"
          cy="84"
          rx="47"
          ry="11.5"
          vectorEffect="non-scaling-stroke"
          className={viewerFocused ? 'stroke-scaps-text stroke-2' : 'stroke-scaps-border-input'}
        />
      </svg>
    </div>
  );
}
