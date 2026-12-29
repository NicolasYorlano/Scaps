import { useEffect, useRef, useState, type FormEvent } from 'react';
import { useLocation, useNavigate } from 'react-router';
import ModelField, { PICK_MODEL_ID } from '@/components/panel/form/ModelField';
import PanelSection from '@/components/panel/PanelSection';
import PhotoGallery from '@/components/panel/form/PhotoGallery';
import ProductFields from '@/components/panel/form/ProductFields';
import {BackLink, ProductColumns, ProductFieldset, ProductFormSkeleton, contentClassName, pageClassName} from '@/components/panel/form/ProductFormLayout';
import SaveBar from '@/components/panel/form/SaveBar';
import { useNameMatches } from '@/hooks/panel/useNameMatches';
import { usePanelPage } from '@/hooks/panel/usePanelPage';
import { useUnsavedChanges } from '@/hooks/panel/useUnsavedChanges';
import { adminListPath, rememberEdited } from '@/lib/panel/admin-list';
import { sentence, toApiError } from '@/lib/api';
import { UnsureError, freeSlug, productCreator, type NewProduct } from '@/lib/panel/create-product';
import { focusField } from '@/lib/forms';
import { productFieldsInput, validateProductFields, type ProductFieldsInput, type ProductFieldsValues } from '@/lib/panel/product-fields';
import {coverKey, editableGallery, firstInvalidPhoto, keptPhotos, renameSuggested, type Gallery} from '@/lib/panel/product-images';
import type { ModelEdit } from '@/lib/panel/product-model';
import { SaveStopped } from '@/lib/panel/save-stopped';
import { uploadPending, type SaveProgress } from '@/lib/panel/uploads';
import { useToastStore } from '@/stores/toast-store';
import type { ProductDetail } from '@/types/product';

const PANEL_PATH = '/admin';
const TITLE = 'Nuevo producto';
const SAVE_ID = 'create-save';

// "Sin terminar" y no "sin crear": si se cortó la conexión, puede que ya esté creado.
const LEAVE_TEXTS = {
  title: '¿Salir sin terminar?',
  message: 'Lo que cargaste en esta pantalla se pierde.',
  confirmLabel: 'Salir sin terminar',
  cancelLabel: 'Seguir creando',
};

const termClassName = 'text-xs font-medium tracking-[0.06em] text-scaps-text-muted uppercase';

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

  const [submitAttempted, setSubmitAttempted] = useState(false);
  // Qué se está haciendo: lo dice la barra. null mientras no se crea.
  const [progress, setProgress] = useState<SaveProgress | null>(null);
  // Por qué se frenó el último intento.
  const [stopped, setStopped] = useState<SaveStopped | null>(null);
  // Pudo quedar creado: se cortó la conexión y no se pudo mirar. Que después no suba un archivo no lo aclara.
  const [unsure, setUnsure] = useState(false);
  // Recuerda lo que mandó: si se pierde la respuesta, el próximo intento reconoce al que ya se creó.
  const [createProduct] = useState(productCreator);

  // El intento en curso: con un doble clic no empieza otro, y al salir de la pantalla lo que falta no sigue.
  const running = useRef<AbortController | null>(null);
  useEffect(() => () => running.current?.abort(), []);

  usePanelPage(TITLE);
  const saving = progress !== null;
  const { values, firstInvalid } = validateProductFields(fields);
  const invalidId = firstInvalid ?? firstInvalidPhoto(gallery) ?? (model.picked ? null : PICK_MODEL_ID);
  const missing = submitAttempted && invalidId !== null ? 'Revisá lo que está marcado en rojo.' : null;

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
    LEAVE_TEXTS,
  );

  // Lo que falló ya no importa si se sacó el archivo que no subió.
  const failedFile = stopped?.file ?? null;
  if (failedFile !== null && ![model.picked, ...keptPhotos(gallery)].some((item) => item?.file === failedFile)) setStopped(null);
  const upload = failedFile ? { file: failedFile, failed: true } : progress?.file ? { file: progress.file, failed: false } : null;

  function changeFields(next: ProductFieldsInput) {
    setFields(next);
    if (validName(next) !== name) setGallery(renameSuggested(gallery, name, validName(next)));
  }

  /** Primero suben los archivos y después se crea. Lo que sale bien queda anotado: volver a intentar sigue desde ahí. */
  async function create(input: ProductFieldsValues, signal: AbortSignal): Promise<ProductDetail> {
    const files = await uploadPending(model, gallery, { signal, onProgress: setProgress, onModel: setModel, onGallery: setGallery });
    const cover = coverKey(files.gallery);
    const product: NewProduct = {
      ...input,
      slug: freeSlug(input.nombre, takenSlugs),
      glb_url: files.model.picked?.url ?? '',
      imagenes: keptPhotos(files.gallery).map(({ key, url, alt }, orden) => ({ url: url ?? '', alt: alt.trim(), orden, es_principal: key === cover })),
    };

    setProgress({ text: 'Creando el producto…' });
    return createProduct(product, files.gallery, signal);
  }

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    // El botón usa aria-disabled, que no frena el envío.
    if (running.current) return;

    setSubmitAttempted(true);
    setStopped(null);
    if (invalidId !== null || !values) {
      if (invalidId !== null) focusField(invalidId);
      return;
    }

    const run = new AbortController();
    running.current = run;
    setProgress({ text: 'Creando el producto…' });
    // Los campos se traban mientras tanto: el foco va al botón en vez de perderse.
    focusField(SAVE_ID);

    try {
      const product = await create(values, run.signal);
      // También si ya se salió de la pantalla: quedó a la venta.
      useToastStore.getState().show({
        message: `${product.nombre} ya está a la venta`,
        link: { to: `/producto/${product.slug}`, label: 'Ver en la tienda' },
      });
      if (run.signal.aborted) return;
      leaving.allowLeave();
      rememberEdited(product.id);
      void navigate(PANEL_PATH);
    } catch (error) {
      const reason = error instanceof SaveStopped ? error : new SaveStopped(sentence(toApiError(error).message));
      setStopped(reason);
      if (reason.file === null) setUnsure(reason instanceof UnsureError);
    } finally {
      running.current = null;
      setProgress(null);
    }
  }

  const status = unsure
    ? 'Puede que ya esté a la venta. Tocá Crear producto de nuevo: si ya se creó, no se repite.'
    : stopped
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
                <PanelSection id="store-title" title="En la tienda">
                  <dl className="flex flex-col gap-1 text-sm">
                    <dt className={termClassName}>Ruta</dt>
                    <dd className={`min-w-0 break-all ${name ? 'text-scaps-text' : 'text-scaps-text-muted'}`}>
                      {name ? `/producto/${freeSlug(name, takenSlugs)}` : 'Se arma con el nombre.'}
                    </dd>
                    <dd className="text-balance text-scaps-text-muted">Una vez creado no cambia, aunque cambies el nombre.</dd>
                  </dl>
                </PanelSection>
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
          progress={progress?.text ?? null}
          problem={stopped?.message ?? missing}
          secondary={{ label: 'Cancelar', onClick: () => void navigate(adminListPath(location.state)) }}
        />
      </form>

      {leaving.dialog}
    </main>
  );
}
