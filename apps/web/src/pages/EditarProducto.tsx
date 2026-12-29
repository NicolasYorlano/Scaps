import { useEffect, useState } from 'react';
import { useParams } from 'react-router';
import EditProductForm from '@/components/panel/form/EditProductForm';
import { BackLink, ProductFormSkeleton, contentClassName, pageClassName } from '@/components/panel/form/ProductFormLayout';
import { buttonClassName } from '@/components/ui/button';
import { useApiQuery } from '@/hooks/useApi';
import { usePanelPage } from '@/hooks/panel/usePanelPage';
import { sentence } from '@/lib/api';
import { focusField } from '@/lib/forms';
import { rememberEdited } from '@/lib/panel/admin-list';
import type { ProductDetail } from '@/types/product';

/** Mientras se verifica la sesión: lo mismo que se ve al cargar. */
export function EditarProductoSkeleton() {
  return (
    <main data-stable-scrollbar className={pageClassName}>
      <p role="status" className="sr-only">
        Cargando producto…
      </p>
      <ProductFormSkeleton />
    </main>
  );
}

/** Edición de un producto, activo o inactivo. La ruta está protegida con RequireAdmin. */
export default function EditarProducto() {
  const { id = '' } = useParams<{ id: string }>();

  // Al volver, su fila queda a la vista.
  useEffect(() => rememberEdited(id), [id]);

  // La ruta de admin: trae también los inactivos.
  const { data, error, loading, reload } = useApiQuery<ProductDetail>(`/admin/products/${encodeURIComponent(id)}`);

  // 404: el id no existe; 400: no es un uuid. Los dos, escritos a mano en la URL.
  const notFound = error?.status === 404 || error?.status === 400;

  // Lo último guardado trae el nombre nuevo, si cambió.
  const [saved, setSaved] = useState<ProductDetail | null>(null);
  const name = (saved?.id === id ? saved : data)?.nombre;
  usePanelPage(name ? `Editar ${name}` : notFound ? 'Producto no encontrado' : 'Editar producto');

  function retry() {
    reload();
    // El botón desaparece al reintentar: el foco va al contenido en vez de perderse.
    focusField('contenido', { preventScroll: true });
  }

  return (
    <main data-stable-scrollbar className={pageClassName}>
      {/* Siempre montado: un lector de pantalla oye la carga. Del error avisa su propio alert. */}
      <p role="status" className="sr-only">
        {loading ? 'Cargando producto…' : ''}
      </p>

      {loading ? (
        <ProductFormSkeleton />
      ) : data ? (
        // Por id: otro producto arranca de cero; volver a pedir el mismo no pisa lo que se está editando.
        <EditProductForm key={data.id} product={data} onSaved={setSaved} />
      ) : (
        <div className={`${contentClassName} flex-1`}>
          <BackLink />
          <div className="flex flex-1 flex-col items-center justify-center gap-2 pb-16 text-center">
            <h1 className="font-display text-heading text-scaps-text">
              {notFound ? 'Producto no encontrado' : 'No pudimos cargar el producto'}
            </h1>
            {!notFound && (
              <>
                <p role="alert" className="text-sm text-scaps-text-secondary">
                  {sentence(error?.message ?? 'Volvé a intentar en un momento')}
                </p>
                <button type="button" onClick={retry} className={`mt-3 ${buttonClassName('secondary', 'sm')}`}>
                  Reintentar
                </button>
              </>
            )}
          </div>
        </div>
      )}
    </main>
  );
}
