import { useEffect, useRef, useState } from 'react';
import ProductImage from './ProductImage';
import type { GalleryImage } from '@/types/product';

// Miniaturas en fila debajo de la foto; desde xl, donde la foto ya es más alta que cinco miniaturas, en columna al costado.
// En columna la tira mide lo que la foto: la lista va absoluta adentro y scrollea si no entra.
const thumbRailClassName = 'relative shrink-0 xl:w-20';
// Sobresale 4 px por lado (-m-1 / -inset-1 con p-1) para que no se recorte el contorno de la miniatura activa.
// En escritorio, barra de scroll fina cuando no entran todas: ::-webkit-scrollbar para Chrome y Safari, scrollbar-width para Firefox.
const thumbListClassName =
  '-m-1 flex gap-3 overflow-x-auto p-1 xl:absolute xl:-inset-1 xl:m-0 xl:flex-col xl:overflow-x-hidden xl:overflow-y-auto lg:[&::-webkit-scrollbar]:size-1 lg:[&::-webkit-scrollbar-thumb]:rounded-full lg:[&::-webkit-scrollbar-thumb]:bg-scaps-border-input lg:[@supports(-moz-appearance:none)]:[scrollbar-color:var(--color-scaps-border-input)_transparent] lg:[@supports(-moz-appearance:none)]:[scrollbar-width:thin]';
// Quedan miniaturas sin ver: el final de la tira se desvanece.
const thumbFadeClassName =
  '[mask-image:linear-gradient(to_right,#000_calc(100%-2.5rem),transparent)] xl:[mask-image:linear-gradient(to_bottom,#000_calc(100%-2.5rem),transparent)]';
// En fila entran cinco justas en cualquier celular; con más, la tira scrollea.
const thumbClassName =
  'w-[calc((100%-3rem)/5)] max-w-16 shrink-0 xl:w-full xl:max-w-none';

// Las fotos de un producto del seed.
const SKELETON_THUMBS = 5;

/** Si a la tira le queda algo por scrollear: a lo ancho cuando va en fila, a lo alto en columna. */
function hasMoreToScroll(list: HTMLElement): boolean {
  const rest = Math.max(
    list.scrollWidth - list.clientWidth - list.scrollLeft,
    list.scrollHeight - list.clientHeight - list.scrollTop,
  );
  return rest > 4;
}

type Props = {
  images: GalleryImage[];
  /** La elegida, o null si ninguna está a la vista. */
  activeId: string | null;
  onSelect: (id: string) => void;
  /** La que está bajo el mouse; null al salir de la tira y no entre miniaturas, para que no parpadee. */
  onPreview: (id: string | null) => void;
};

/** La tira de miniaturas: se elige con un clic, y con el mouse encima se ve en grande. */
export default function GalleryThumbs({ images, activeId, onSelect, onPreview }: Props) {
  const [moreThumbs, setMoreThumbs] = useState(false);
  const listRef = useRef<HTMLUListElement>(null);

  useEffect(() => {
    const list = listRef.current;
    if (!list) return;
    // Cambia con el ancho de la pantalla: la tira pasa de fila a columna.
    const observer = new ResizeObserver(() =>
      setMoreThumbs(hasMoreToScroll(list)),
    );
    observer.observe(list);
    return () => observer.disconnect();
  }, []);

  return (
    <div className={thumbRailClassName}>
      <ul
        ref={listRef}
        className={`${thumbListClassName} ${moreThumbs ? thumbFadeClassName : ''}`}
        onScroll={(e) => setMoreThumbs(hasMoreToScroll(e.currentTarget))}
        onPointerLeave={() => onPreview(null)}
      >
        {images.map((img) => (
          <li key={img.id} className={thumbClassName}>
            <button
              type="button"
              aria-label={img.alt}
              aria-current={img.id === activeId}
              // El dedo no tiene hover: en el celular se elige tocando.
              onPointerEnter={(e) => {
                if (e.pointerType !== 'touch') onPreview(img.id);
              }}
              onClick={() => onSelect(img.id)}
              className={`block w-full rounded-scaps outline-2 outline-offset-2 transition-[outline-color] focus-visible:outline-scaps-text ${
                img.id === activeId
                  ? 'outline-scaps-border-primary'
                  : 'outline-transparent hover:outline-scaps-border-input'
              }`}
            >
              <ProductImage image={img} aspect="square" />
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}

export function GalleryThumbsSkeleton() {
  return (
    <div className={thumbRailClassName}>
      <ul className={`${thumbListClassName} overflow-hidden!`}>
        {Array.from({ length: SKELETON_THUMBS }, (_, i) => (
          <li
            key={i}
            className={`${thumbClassName} aspect-square rounded-scaps bg-scaps-placeholder`}
          />
        ))}
      </ul>
    </div>
  );
}
