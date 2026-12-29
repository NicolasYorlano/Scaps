import { useState, type FormEvent } from 'react';
import { useLocation, useNavigate } from 'react-router';
import ModelField, { PICK_MODEL_ID } from '@/components/panel/form/ModelField';
import PanelSection from '@/components/panel/PanelSection';
import PhotoGallery from '@/components/panel/form/PhotoGallery';
import ProductFields from '@/components/panel/form/ProductFields';
import {BackLink, ProductColumns, ProductFieldset, ProductFormSkeleton, contentClassName, pageClassName} from '@/components/panel/form/ProductFormLayout';
import SaveBar from '@/components/panel/form/SaveBar';
import { NewStoreInfo } from '@/components/panel/form/StoreInfo';
import ConfirmDialog from '@/components/ui/ConfirmDialog';
import { useNameMatches } from '@/hooks/panel/useNameMatches';
import { usePanelPage } from '@/hooks/panel/usePanelPage';
import { useSaveRun } from '@/hooks/panel/useSaveRun';
import { useUnsavedChanges } from '@/hooks/panel/useUnsavedChanges';
import { adminListPath, rememberEdited } from '@/lib/panel/admin-list';
import { UnsureError, freeSlug, productCreator, type NewProduct } from '@/lib/panel/create-product';
import { productFieldsInput, validateProductFields, type ProductFieldsInput, type ProductFieldsValues } from '@/lib/panel/product-fields';
import {coverKey, editableGallery, firstInvalidPhoto, keptPhotos, renameSuggested, type Gallery} from '@/lib/panel/product-images';
import type { ModelEdit } from '@/lib/panel/product-model';
import { uploadPending } from '@/lib/panel/uploads';
import { useToastStore } from '@/stores/toast-store';
import type { ProductDetail } from '@/types/product';

const PANEL_PATH = '/admin';
const TITLE = 'Nuevo producto';
const SAVE_ID = 'create-save';
const CREATING = 'Creando el producto…';

/** El nombre, si sirve: lo llevan las frases sugeridas y la ruta. */
function validName(fields: ProductFieldsInput): string {
  return validateProductFields(fields).errors.nombre === null ? fields.nombre.trim() : '';
}

/** Mientras se verifica la sesión. */
export function NuevoProductoSkeleton() {
  return (
    <main data-stable-scrollbar className={pageClassName}>
      <p role="status" className="sr-only">
        Cargando…
      </p>
      <ProductFormSkeleton title={TITLE} />
    </main>
  );
}

/** Alta de un producto. Las mismas piezas que la edición; se crea todo junto y queda a la venta. */
export default function NuevoProducto() {
  const navigate = useNavigate();
  const location = useLocation();
  const [fields, setFields] = useState<ProductFieldsInput>(() => productFieldsInput());
  const [gallery, setGallery] = useState<Gallery>(() => editableGallery({ imagenes: [] }));
  const [model, setModel] = useState<ModelEdit>({ picked: null, rejected: null });

  // Pudo quedar creado: se cortó la conexión y no se pudo mirar. Que después no suba un archivo no lo aclara.
  const [unsure, setUnsure] = useState(false);
  // Recuerda lo que mandó: si se pierde la respuesta, el próximo intento reconoce al que ya se creó.
  const [createProduct] = useState(productCreator);

  const { values, firstInvalid } = validateProductFields(fields);
  const invalidId = firstInvalid ?? firstInvalidPhoto(gallery) ?? (model.picked ? null : PICK_MODEL_ID);
  const save = useSaveRun({ saveId: SAVE_ID, startText: CREATING, invalidId, model, gallery });
  const { submitAttempted, saving, upload } = save;
  usePanelPage(TITLE);

  const name = validName(fields);
  const matches = useNameMatches(name);
  const repeated = matches.filter(({ nombre }) => nombre.trim().toLowerCase() === name.toLowerCase()).length;
  const takenSlugs = matches.map(({ slug }) => slug);
  const nameNotice =
    repeated === 0
      ? null
      : `${repeated === 1 ? 'Ya hay un producto que se llama así' : `Ya hay ${repeated} productos que se llaman así`}. Podés crearlo igual.`;

  const leaving = useUnsavedChanges(
    Object.values(fields).some((text) => text.trim() !== '') || model.picked !== null || keptPhotos(gallery).length > 0,
  );

  function changeFields(next: ProductFieldsInput) {
    setFields(next);
    if (validName(next) !== name) setGallery(renameSuggested(gallery, name, validName(next)));
  }

  /** Primero suben los archivos y después se crea. Lo que sale bien queda anotado: volver a intentar sigue desde ahí. */
  async function create(input: ProductFieldsValues, signal: AbortSignal): Promise<ProductDetail> {
    const files = await uploadPending(model, gallery, { signal, onProgress: save.setProgress, onModel: setModel, onGallery: setGallery });
    const cover = coverKey(files.gallery);
    const product: NewProduct = {
      ...input,
      slug: freeSlug(input.nombre, takenSlugs),
      glb_url: files.model.picked?.url ?? '',
      imagenes: keptPhotos(files.gallery).map(({ key, url, alt }, orden) => ({ url: url ?? '', alt: alt.trim(), orden, es_principal: key === cover })),
    };

    save.setProgress({ text: CREATING });
    return createProduct(product, files.gallery, signal);
  }

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    await save.start({
      values,
      async task(input, signal) {
        const product = await create(input, signal);
        // También si ya se salió de la pantalla: quedó a la venta.
        useToastStore.getState().show({
          message: `${product.nombre} ya está a la venta`,
          link: { to: `/producto/${product.slug}`, label: 'Ver en la tienda' },
        });
        if (signal.aborted) return;
        leaving.allowLeave();
        rememberEdited(product.id);
        void navigate(PANEL_PATH);
      },
      onStopped(reason) {
        if (reason.file === null) setUnsure(reason instanceof UnsureError);
      },
    });
  }

  const status = unsure
    ? 'Puede que ya esté a la venta. Tocá Crear producto de nuevo: si ya se creó, no se repite.'
    : save.stopped
      ? 'El producto todavía no se creó.'
      : 'Al crearlo queda a la venta.';

  return (
    <main data-stable-scrollbar className={pageClassName}>
      <div className={contentClassName}>
        <BackLink />
        <h1 className="mt-2 font-display text-heading text-scaps-text">{TITLE}</h1>
      </div>

      {/* noValidate: los avisos los da el formulario, no el globo del navegador. */}
      <form noValidate className="flex flex-1 flex-col" onSubmit={(e) => void handleSubmit(e)}>
        <ProductFieldset saving={saving}>
          <ProductColumns
            side={
              <>
                <ModelField url={null} productName={name} value={model} onChange={setModel} submitAttempted={submitAttempted} upload={upload} />
                <NewStoreInfo path={name ? `/producto/${freeSlug(name, takenSlugs)}` : null} />
              </>
            }
          >
            <PanelSection id="data-title" title="Datos">
              <ProductFields value={fields} onChange={changeFields} submitAttempted={submitAttempted} nameNotice={nameNotice} />
              {/* Siempre montado: un lector de pantalla oye el aviso, que aparece solo. */}
              <p role="status" className="sr-only">
                {nameNotice}
              </p>
            </PanelSection>
            <PhotoGallery gallery={gallery} onChange={setGallery} productName={name} submitAttempted={submitAttempted} upload={upload} />
          </ProductColumns>
        </ProductFieldset>

        <SaveBar
          saveId={SAVE_ID}
          saveLabel="Crear producto"
          savingLabel="Creando…"
          status={status}
          progress={save.progress}
          problem={save.problem}
          secondary={{ label: 'Cancelar', onClick: () => void navigate(adminListPath(location.state)) }}
        />
      </form>

      {/* "Sin terminar" y no "sin crear": si se cortó la conexión, puede que ya esté creado. */}
      <ConfirmDialog
        {...leaving.dialog}
        title="¿Salir sin terminar?"
        message={<p>Lo que cargaste en esta pantalla se pierde.</p>}
        confirmLabel="Salir sin terminar"
        cancelLabel="Seguir creando"
      />
    </main>
  );
}
