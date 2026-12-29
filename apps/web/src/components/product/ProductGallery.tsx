import { useState } from 'react';
import GalleryThumbs, { GalleryThumbsSkeleton } from './GalleryThumbs';
import GalleryViewer from './GalleryViewer';
import PhotoLightbox from './PhotoLightbox';
import ProductImage from './ProductImage';
import ZoomButton from './ZoomButton';
import { useModelView } from '@/hooks/viewer/useModelView';
import type { ProductDetail } from '@/types/product';

const mainImageClassName = 'min-w-0 max-w-175 flex-1';

/** Las fotos de la ficha y su modelo en 3D. Va con key={slug}: cada producto arranca en la foto principal. */
export default function ProductGallery({ product }: { product: ProductDetail }) {
  const images = [...product.imagenes].sort((a, b) => a.orden - b.orden);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  // Miniatura bajo el mouse: se ve en grande sin quedar elegida.
  const [previewId, setPreviewId] = useState<string | null>(null);
  // Foto abierta en grande; null si el visor ampliado está cerrado.
  const [zoomedId, setZoomedId] = useState<string | null>(null);
  const model = useModelView();

  const main = images.find((img) => img.es_principal) ?? images[0];
  const active = images.find((img) => img.id === selectedId) ?? main;
  if (!active) return null;

  const shown = images.find((img) => img.id === previewId) ?? active;

  // Pasa a la foto de al lado, dando la vuelta.
  function selectByStep(step: 1 | -1) {
    const index = images.findIndex((img) => img.id === active.id);
    setSelectedId(images[(index + step + images.length) % images.length].id);
  }

  return (
    <>
      <div className={mainImageClassName}>
        <div className="relative rounded-scaps bg-scaps-photo">
          {/* Todas apiladas: cambiar de foto es un fundido, sin volver a montarla. */}
          {images.map((img, i) => (
            <div
              key={img.id}
              aria-hidden={img.id !== shown.id}
              className={`transition-opacity duration-150 motion-reduce:transition-none ${i > 0 ? 'absolute inset-0' : ''} ${img.id === shown.id ? '' : 'pointer-events-none opacity-0'}`}
            >
              <ProductImage
                image={img}
                aspect="detail"
                priority={img.id === main?.id}
              />
            </div>
          ))}
          {model.view === 'closed' && <ZoomButton onZoom={() => setZoomedId(active.id)} onSwipe={selectByStep} />}
          <GalleryViewer product={product} model={model} />
        </div>
      </div>

      {images.length > 1 && (
        <GalleryThumbs
          images={images}
          // En 3D ninguna foto está activa.
          activeId={model.view === '3d' ? null : active.id}
          onSelect={(id) => {
            setSelectedId(id);
            model.close();
          }}
          onPreview={setPreviewId}
        />
      )}

      {/* Al pasar de foto adentro, la ficha queda en la misma al cerrar. */}
      <PhotoLightbox
        images={images}
        currentId={zoomedId}
        onChange={(id) => {
          setZoomedId(id);
          setSelectedId(id);
        }}
        onClose={() => setZoomedId(null)}
      />
    </>
  );
}

export function ProductGallerySkeleton() {
  return (
    <>
      <div className={mainImageClassName}>
        {/* Misma proporción que el aspect "detail" de ProductImage. */}
        <div className="aspect-square max-h-[calc(100svh-4rem)] rounded-scaps bg-scaps-placeholder md:aspect-700/520" />
      </div>
      <GalleryThumbsSkeleton />
    </>
  );
}
