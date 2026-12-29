import { useEffect, useRef, useState, type FormEvent } from 'react';
import { useSaveRun } from './useSaveRun';
import { api } from '@/lib/api';
import { focusField } from '@/lib/forms';
import { galleryChanged, syncGallery } from '@/lib/panel/gallery-sync';
import { EDIT_SAVE_ID, EDIT_TITLE_ID, orderedParts, partList, type Part } from '@/lib/panel/product-edit';
import {PRODUCT_FIELD_IDS, changedFields, productFieldsInput, validateProductFields, type ProductFieldsInput, type ProductFieldsValues} from '@/lib/panel/product-fields';
import { editableGallery, firstInvalidPhoto, type Gallery } from '@/lib/panel/product-images';
import type { ModelEdit } from '@/lib/panel/product-model';
import { SaveStopped } from '@/lib/panel/save-stopped';
import { uploadPending } from '@/lib/panel/uploads';
import { useToastStore } from '@/stores/toast-store';
import type { ProductDetail } from '@/types/product';

// El modelo guardado, sin otro elegido.
const SAVED_MODEL: ModelEdit = { picked: null, rejected: null };

/**
 * La edición de un producto: lo guardado, lo que se cambió en la pantalla, y guardar o descartar todo junto.
 * `onSaved` recibe lo que devolvió cada guardado.
 */
export function useProductEdit(product: ProductDetail, onSaved: (product: ProductDetail) => void) {
  // Lo guardado: contra esto se compara lo que hay en la pantalla.
  const [saved, setSaved] = useState(product);
  const [fields, setFields] = useState<ProductFieldsInput>(() => productFieldsInput(product));
  const [gallery, setGallery] = useState<Gallery>(() => editableGallery(product));
  const [model, setModel] = useState(SAVED_MODEL);
  // Lo que mandó un guardado que se cortó: pudo llegar o no, así que sigue pendiente aunque se deshaga a mano.
  const [unsure, setUnsure] = useState<Part[]>([]);

  const { values, errors, firstInvalid } = validateProductFields(fields);
  const { submitAttempted, saving, progress, setProgress, stopped, problem, upload, clear, start } = useSaveRun({
    saveId: EDIT_SAVE_ID,
    startText: 'Guardando…',
    invalidId: firstInvalid ?? firstInvalidPhoto(gallery),
    model,
    gallery,
  });

  // A dónde va el foco al terminar de guardar: hasta entonces, los campos no lo reciben.
  const focusAfter = useRef<string | null>(null);
  useEffect(() => {
    const id = focusAfter.current;
    if (id === null || saving) return;
    focusAfter.current = null;
    focusField(id, { preventScroll: id === EDIT_TITLE_ID });
  }, [saving]);

  const stockMoved = stopped?.focusId === PRODUCT_FIELD_IDS.stock;
  const pending = new Set<Part>([...unsure, ...changedFields(fields, saved)]);
  // Aunque el stock de ahora sea justo el escrito, hay que volver a mirarlo.
  if (stockMoved) pending.add('stock');
  if (galleryChanged(saved.imagenes, gallery)) pending.add('imagenes');
  if (model.picked) pending.add('glb_url');
  const unsaved = orderedParts(pending);
  const dirty = unsaved.length > 0;

  // Lo que falló, o lo que faltaba, ya no importa si se deshizo todo a mano.
  if (!dirty && (stopped || submitAttempted)) clear();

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
    clear();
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
    // Sin cambios no hay barra, pero Enter en la frase de una foto envía igual.
    if (!dirty) return;

    await start({
      values,
      async task(input, signal) {
        const next = await save(input, signal);
        signal.throwIfAborted();
        reset(next);
        useToastStore.getState().show({
          message: 'Cambios guardados',
          ...(next.activo && { link: { to: `/producto/${next.slug}`, label: 'Ver en la tienda' } }),
        });
        // La barra se va: el foco pasa al título.
        focusAfter.current = EDIT_TITLE_ID;
      },
      onStopped(reason) {
        focusAfter.current = reason.focusId ?? EDIT_SAVE_ID;
      },
    });
  }

  // Con ConfirmDialog: si falla, rechaza y el error se ve adentro del diálogo.
  async function discard() {
    // Después de un corte, qué quedó guardado lo sabe el servidor.
    reset(unsure.length > 0 ? await api.get<ProductDetail>(`/admin/products/${saved.id}`) : saved);
    requestAnimationFrame(() => focusField(EDIT_TITLE_ID, { preventScroll: true }));
  }

  /** Algo que se guardó por otro lado, como lo del menú: no toca lo que se está editando. */
  function markSaved(changes: Partial<ProductDetail>) {
    setSaved((prev) => ({ ...prev, ...changes }));
  }

  return {
    saved,
    fields,
    setFields,
    gallery,
    setGallery,
    model,
    setModel,
    submitAttempted,
    /** El nombre para las frases sugeridas: el escrito o, si no sirve, el guardado. */
    validName: errors.nombre === null ? fields.nombre.trim() : saved.nombre,
    stockMoved,
    dirty,
    /** Lo que falta guardar, para leer: "precio y fotos". */
    unsavedList: partList(unsaved),
    /** Un guardado se cortó: una parte pudo quedar guardada. */
    unsure: unsure.length > 0,
    saving,
    progress,
    problem,
    upload,
    handleSubmit,
    discard,
    markSaved,
  };
}
