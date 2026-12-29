import { useEffect, useRef, useState, type FormEvent } from 'react';
import { useParams } from 'react-router';
import ConfirmDialog from '@/components/ui/ConfirmDialog';
import ModelField from '@/components/panel/form/ModelField';
import PanelSection from '@/components/panel/PanelSection';
import PhotoGallery from '@/components/panel/form/PhotoGallery';
import ProductDialogs, { type ProductDialog } from '@/components/panel/ProductDialogs';
import ProductFields from '@/components/panel/form/ProductFields';
import ProductMenu, { type ProductAction } from '@/components/panel/ProductMenu';
import {BackLink, ProductColumns, ProductFieldset, ProductFormSkeleton, contentClassName, pageClassName} from '@/components/panel/form/ProductFormLayout';
import SaveBar from '@/components/panel/form/SaveBar';
import StoreLink from '@/components/panel/StoreLink';
import { useApiQuery } from '@/hooks/useApi';
import { usePanelPage } from '@/hooks/panel/usePanelPage';
import { useUnsavedChanges } from '@/hooks/panel/useUnsavedChanges';
import { rememberEdited } from '@/lib/panel/admin-list';
import { api, sentence, toApiError } from '@/lib/api';
import { focusField } from '@/lib/forms';
import { galleryChanged, syncGallery } from '@/lib/panel/gallery-sync';
import { reactivateProduct } from '@/lib/panel/product-actions';
import {PRODUCT_FIELD_IDS, changedFields, productFieldsInput, validateProductFields, type ProductFieldsInput, type ProductFieldsValues} from '@/lib/panel/product-fields';
import { editableGallery, firstInvalidPhoto, keptPhotos, type Gallery } from '@/lib/panel/product-images';
import type { ModelEdit } from '@/lib/panel/product-model';
import { SaveStopped } from '@/lib/panel/save-stopped';
import { uploadPending, type SaveProgress } from '@/lib/panel/uploads';
import { useToastStore } from '@/stores/toast-store';
import type { ProductDetail } from '@/types/product';

const TITLE_ID = 'edit-title';
const SAVE_ID = 'edit-save';

const secondaryButtonClassName =
  'h-11 justify-center rounded-scaps border border-scaps-border-input px-5 text-sm font-medium whitespace-nowrap text-scaps-text-secondary transition-colors hover:border-scaps-border-primary hover:bg-scaps-card-highlight hover:text-scaps-text-on-primary';
const badgeClassName =
  'rounded-full border border-scaps-page/15 bg-scaps-feature px-2 py-0.5 text-[11px] leading-4 font-medium tracking-wider whitespace-nowrap text-scaps-page uppercase';
const termClassName = 'text-xs font-medium tracking-[0.06em] text-scaps-text-muted uppercase';

// Lo que se puede cambiar, por su campo en el contrato. La barra lo nombra así y en este orden.
const PART_NAMES = { nombre: 'nombre', descripcion: 'descripción', precio: 'precio', stock: 'stock', imagenes: 'fotos', glb_url: 'modelo 3D' };
type Part = keyof typeof PART_NAMES;

// El modelo guardado, sin otro elegido.
const SAVED_MODEL: ModelEdit = { picked: null, rejected: null };

const LEAVE_TEXTS = {
  title: '¿Salir sin guardar?',
  message: 'Los cambios que hiciste en esta pantalla se pierden.',
  confirmLabel: 'Salir sin guardar',
  cancelLabel: 'Seguir editando',
};

const listFormat = new Intl.ListFormat('es-AR');
const dateFormat = new Intl.DateTimeFormat('es-AR', { dateStyle: 'long' });

type FormProps = {
  product: ProductDetail;
  /** Lo que devolvió el guardado: la pantalla actualiza el título de la pestaña. */
  onSaved: (product: ProductDetail) => void;
};

/** La edición, con el producto ya cargado. Todo se cambia en la pantalla y se guarda junto. */
function EditForm({ product, onSaved }: FormProps) {
  // Lo guardado: contra esto se compara lo que hay en la pantalla.
  const [saved, setSaved] = useState(product);
  const [fields, setFields] = useState<ProductFieldsInput>(() => productFieldsInput(product));
  const [gallery, setGallery] = useState<Gallery>(() => editableGallery(product));
  const [model, setModel] = useState(SAVED_MODEL);
  // Lo que mandó un guardado que se cortó: pudo llegar o no, así que sigue pendiente aunque se deshaga a mano.
  const [unsure, setUnsure] = useState<Part[]>([]);

  const [submitAttempted, setSubmitAttempted] = useState(false);
  // Qué se está haciendo: lo dice la barra. null mientras no se guarda.
  const [progress, setProgress] = useState<SaveProgress | null>(null);
  // Por qué se frenó el último guardado.
  const [stopped, setStopped] = useState<SaveStopped | null>(null);
  const [discarding, setDiscarding] = useState(false);
  const [dialog, setDialog] = useState<ProductDialog | null>(null);

  // 404: no hay destacado. Solo hace falta para decir cuál sale al destacar este.
  const featured = useApiQuery<ProductDetail>('/products/featured');

  // El guardado en curso: con un doble clic no empieza otro, y al salir de la pantalla se corta.
  const running = useRef<AbortController | null>(null);
  useEffect(() => () => running.current?.abort(), []);

  // A dónde va el foco al terminar de guardar: hasta entonces, los campos no lo reciben.
  const focusAfter = useRef<string | null>(null);
  const saving = progress !== null;
  useEffect(() => {
    const id = focusAfter.current;
    if (id === null || saving) return;
    focusAfter.current = null;
    focusField(id, { preventScroll: id === TITLE_ID });
  }, [saving]);

  const { values, errors, firstInvalid } = validateProductFields(fields);
  const invalidId = firstInvalid ?? firstInvalidPhoto(gallery);
  const missing = submitAttempted && invalidId !== null ? 'Revisá lo que está marcado en rojo.' : null;

  const stockMoved = stopped?.focusId === PRODUCT_FIELD_IDS.stock;
  const pending = new Set<Part>([...unsure, ...changedFields(fields, saved)]);
  // Aunque el stock de ahora sea justo el escrito, hay que volver a mirarlo.
  if (stockMoved) pending.add('stock');
  if (galleryChanged(saved.imagenes, gallery)) pending.add('imagenes');
  if (model.picked) pending.add('glb_url');
  const unsaved = (Object.keys(PART_NAMES) as Part[]).filter((part) => pending.has(part));
  const unsavedList = listFormat.format(unsaved.map((part) => PART_NAMES[part]));

  const dirty = unsaved.length > 0;
  const leaving = useUnsavedChanges(dirty, LEAVE_TEXTS);

  // Lo que falló, o lo que faltaba, ya no importa si se deshizo todo a mano o se sacó el archivo que no subió.
  const failedFile = stopped?.file ?? null;
  const failedGone = failedFile !== null && ![model.picked, ...keptPhotos(gallery)].some((item) => item?.file === failedFile);
  if (stopped && (!dirty || failedGone)) setStopped(null);
  if (submitAttempted && !dirty) setSubmitAttempted(false);

  /** Los datos y el modelo pasan a ser los guardados. */
  function showSaved(next: ProductDetail) {
    setSaved(next);
    setFields(productFieldsInput(next));
    setModel(SAVED_MODEL);
    onSaved(next);
  }

  /** La pantalla entera pasa a mostrar lo guardado. */
  function reset(next: ProductDetail) {
    showSaved(next);
    setGallery(editableGallery(next));
    setUnsure([]);
    setSubmitAttempted(false);
    setStopped(null);
  }

  /** El stock baja con cada compra: pisarlo con un total viejo devolvería lo que ya se vendió. */
  async function checkStock(total: number) {
    const { stock } = await api.get<ProductDetail>(`/admin/products/${saved.id}`);
    // El total escrito también vale si pudo dejarlo un guardado que se cortó.
    if (stock === saved.stock || (stock === total && unsure.includes('stock'))) return;
    setSaved((prev) => ({ ...prev, stock }));
    throw new SaveStopped('El stock cambió mientras editabas. Revisá el total y volvé a guardar.', { focusId: PRODUCT_FIELD_IDS.stock });
  }

  /**
   * Primero suben los archivos, después van los datos y al final las fotos. Lo que sale bien queda anotado en el
   * estado: si algo falla, volver a guardar sigue desde ahí. Con `signal` cortada, lo que falta no sigue.
   */
  async function save(input: ProductFieldsValues, signal: AbortSignal): Promise<ProductDetail> {
    const stockPending = unsaved.includes('stock');
    if (stockPending) await checkStock(input.stock);

    const files = await uploadPending(model, gallery, { signal, onProgress: setProgress, onModel: setModel, onGallery: setGallery });

    setProgress({ text: 'Guardando…' });
    // Subir archivos puede llevar un rato: se vuelve a mirar.
    if (stockPending && (files.model !== model || files.gallery !== gallery)) await checkStock(input.stock);

    let current = saved;
    const data = unsaved.filter((part) => part !== 'imagenes');
    if (data.length > 0) {
      signal.throwIfAborted();
      setUnsure([...unsure, ...data]);
      const next = { ...input, glb_url: files.model.picked?.url ?? saved.glb_url };
      current = await api.patch<ProductDetail>(`/products/${saved.id}`, Object.fromEntries(data.map((part) => [part, next[part]])));
      showSaved(current);
    }

    if (unsaved.includes('imagenes')) {
      setUnsure(['imagenes']);
      current = await syncGallery(saved.id, files.gallery, signal);
    }
    return current;
  }

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    // El botón usa aria-disabled, que no frena el envío.
    if (running.current || !dirty) return;

    setSubmitAttempted(true);
    setStopped(null);
    if (invalidId !== null || !values) {
      if (invalidId !== null) focusField(invalidId);
      return;
    }

    const run = new AbortController();
    running.current = run;
    setProgress({ text: 'Guardando…' });
    // Los campos se traban mientras se guarda: el foco va al botón en vez de perderse.
    focusField(SAVE_ID);

    try {
      const next = await save(values, run.signal);
      run.signal.throwIfAborted();
      reset(next);
      useToastStore.getState().show({
        message: 'Cambios guardados',
        ...(next.activo && { link: { to: `/producto/${next.slug}`, label: 'Ver en la tienda' } }),
      });
      // La barra se va: el foco pasa al título.
      focusAfter.current = TITLE_ID;
    } catch (error) {
      const reason = error instanceof SaveStopped ? error : new SaveStopped(sentence(toApiError(error).message));
      setStopped(reason);
      focusAfter.current = reason.focusId ?? SAVE_ID;
    } finally {
      running.current = null;
      setProgress(null);
    }
  }

  // Con ConfirmDialog: si falla, rechaza y el error se ve adentro del diálogo.
  async function discard() {
    // Después de un corte, qué quedó guardado lo sabe el servidor.
    reset(unsure.length > 0 ? await api.get<ProductDetail>(`/admin/products/${saved.id}`) : saved);
    requestAnimationFrame(() => focusField(TITLE_ID, { preventScroll: true }));
  }

  // Lo del menú se guarda en el momento, sin tocar lo que se está editando.
  async function applyAction(action: ProductAction) {
    if (action === 'feature') setSaved((prev) => ({ ...prev, destacado: true }));
    if (action === 'reactivate') setSaved((prev) => ({ ...prev, activo: true }));
    if (action === 'deactivate') setSaved((prev) => ({ ...prev, activo: false, destacado: false }));
    await featured.refresh();
  }

  function handleAction(action: ProductAction) {
    if (action === 'reactivate') void reactivateProduct(saved, () => applyAction(action));
    else setDialog({ action, product: saved });
  }

  const upload = failedFile ? { file: failedFile, failed: true } : progress?.file ? { file: progress.file, failed: false } : null;
  const storePath = `/producto/${saved.slug}`;

  return (
    <>
      <div className={contentClassName}>
        <BackLink />

        <header className="mt-2 flex items-start justify-between gap-4">
          <div className="min-w-0">
            <h1 id={TITLE_ID} tabIndex={-1} className="font-display text-heading wrap-break-word text-scaps-text outline-none">
              {saved.nombre}
            </h1>
            <p className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-scaps-text-secondary">
              {saved.activo ? 'A la venta' : 'De baja: no se ve en la tienda'}
              {saved.destacado && <span className={badgeClassName}>Destacado</span>}
            </p>
          </div>
          {/* inert: lo del menú no se cruza con un guardado en curso. */}
          <div inert={saving} className="-mr-3.5 flex shrink-0 items-center gap-1 max-md:-mt-1">
            {saved.activo && (
              <StoreLink to={storePath} className={`max-md:hidden ${secondaryButtonClassName}`}>
                Ver en la tienda
              </StoreLink>
            )}
            <ProductMenu product={saved} onAction={handleAction} editing />
          </div>
        </header>
      </div>

      {/* noValidate: los avisos los da el formulario, no el globo del navegador. */}
      <form noValidate className="flex flex-1 flex-col" onSubmit={(e) => void handleSubmit(e)}>
        <ProductFieldset saving={saving}>
          <ProductColumns
            side={
              <>
                <ModelField
                  url={saved.glb_url}
                  productName={saved.nombre}
                  value={model}
                  onChange={setModel}
                  upload={upload}
                />
                <PanelSection id="store-title" title="En la tienda">
                  <dl className="flex flex-col gap-4 text-sm">
                    <div className="flex flex-col gap-1">
                      <dt className={termClassName}>Ruta</dt>
                      <dd className="min-w-0 wrap-break-word text-scaps-text">
                        {saved.activo ? (
                          <StoreLink to={storePath} className="-my-3 max-w-full py-3 underline underline-offset-4">
                            <span className="min-w-0 break-all">{storePath}</span>
                          </StoreLink>
                        ) : (
                          storePath
                        )}
                      </dd>
                      <dd className="text-balance text-scaps-text-muted">La ruta no cambia aunque cambies el nombre.</dd>
                    </div>
                    <div className="flex flex-col gap-1">
                      <dt className={termClassName}>Creado</dt>
                      <dd className="text-scaps-text">{dateFormat.format(new Date(saved.creado_en))}</dd>
                    </div>
                  </dl>
                </PanelSection>
              </>
            }
          >
            <PanelSection id="data-title" title="Datos">
              <ProductFields value={fields} onChange={setFields} submitAttempted={submitAttempted} saved={saved} stockMoved={stockMoved} />
            </PanelSection>
            <PhotoGallery
              gallery={gallery}
              onChange={setGallery}
              productName={errors.nombre === null ? fields.nombre.trim() : saved.nombre}
              submitAttempted={submitAttempted}
              upload={upload}
            />
          </ProductColumns>
        </ProductFieldset>

        <SaveBar
          saveId={SAVE_ID}
          saveLabel="Guardar cambios"
          savingLabel="Guardando…"
          status={`Sin guardar: ${unsavedList}`}
          progress={progress?.text ?? null}
          problem={stopped?.message ?? missing}
          secondary={{ label: 'Descartar', danger: true, onClick: () => setDiscarding(true) }}
          hidden={!dirty}
        />
      </form>

      {/* Afuera del formulario: el del stock tiene el suyo. */}
      {dialog && (
        <ProductDialogs
          dialog={dialog}
          featured={featured.data}
          onChanged={() => applyAction(dialog.action)}
          onClose={() => setDialog(null)}
        />
      )}
      <ConfirmDialog
        open={discarding}
        title="¿Descartar los cambios?"
        message={
          <>
            <p>Se pierde lo que no guardaste: {unsavedList}.</p>
            {unsure.length > 0 && <p>Lo que ya se guardó queda.</p>}
          </>
        }
        confirmLabel="Descartar"
        cancelLabel="Seguir editando"
        onConfirm={discard}
        onClose={() => setDiscarding(false)}
      />
      {leaving.dialog}
    </>
  );
}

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
        <EditForm key={data.id} product={data} onSaved={setSaved} />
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
                <button type="button" onClick={retry} className={`mt-3 ${secondaryButtonClassName}`}>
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
