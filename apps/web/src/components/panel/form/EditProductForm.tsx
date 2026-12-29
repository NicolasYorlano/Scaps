import { useState } from 'react';
import EditHeader from './EditHeader';
import ModelField from './ModelField';
import PhotoGallery from './PhotoGallery';
import ProductFields from './ProductFields';
import { BackLink, ProductColumns, ProductFieldset, contentClassName } from './ProductFormLayout';
import SaveBar from './SaveBar';
import StoreInfo from './StoreInfo';
import PanelSection from '@/components/panel/PanelSection';
import ProductDialogs, { type ProductDialog } from '@/components/panel/ProductDialogs';
import type { ProductAction } from '@/components/panel/ProductMenu';
import ConfirmDialog from '@/components/ui/ConfirmDialog';
import { useApiQuery } from '@/hooks/useApi';
import { useProductEdit } from '@/hooks/panel/useProductEdit';
import { useUnsavedChanges } from '@/hooks/panel/useUnsavedChanges';
import { reactivateProduct } from '@/lib/panel/product-actions';
import { EDIT_SAVE_ID } from '@/lib/panel/product-edit';
import type { ProductDetail } from '@/types/product';

type Props = {
  product: ProductDetail;
  /** Lo que devolvió el guardado: la pantalla actualiza el título de la pestaña. */
  onSaved: (product: ProductDetail) => void;
};

/** La edición, con el producto ya cargado. Todo se cambia en la pantalla y se guarda junto. */
export default function EditProductForm({ product, onSaved }: Props) {
  const [discarding, setDiscarding] = useState(false);
  const [dialog, setDialog] = useState<ProductDialog | null>(null);

  // 404: no hay destacado. Solo hace falta para decir cuál sale al destacar este.
  const featured = useApiQuery<ProductDetail>('/products/featured');

  const edit = useProductEdit(product, onSaved);
  const { saved, saving, submitAttempted, unsavedList, upload } = edit;
  const leaving = useUnsavedChanges(edit.dirty);

  // Lo del menú se guarda en el momento, sin tocar lo que se está editando.
  async function applyAction(action: ProductAction) {
    if (action === 'feature') edit.markSaved({ destacado: true });
    if (action === 'reactivate') edit.markSaved({ activo: true });
    if (action === 'deactivate') edit.markSaved({ activo: false, destacado: false });
    await featured.refresh();
  }

  function handleAction(action: ProductAction) {
    if (action === 'reactivate') void reactivateProduct(saved, () => applyAction(action));
    else setDialog({ action, product: saved });
  }

  return (
    <>
      <div className={contentClassName}>
        <BackLink />
        <EditHeader product={saved} saving={saving} onAction={handleAction} />
      </div>

      {/* noValidate: los avisos los da el formulario, no el globo del navegador. */}
      <form noValidate className="flex flex-1 flex-col" onSubmit={(e) => void edit.handleSubmit(e)}>
        <ProductFieldset saving={saving}>
          <ProductColumns
            side={
              <>
                <ModelField url={saved.glb_url} productName={saved.nombre} value={edit.model} onChange={edit.setModel} upload={upload} />
                <StoreInfo product={saved} />
              </>
            }
          >
            <PanelSection id="data-title" title="Datos">
              <ProductFields value={edit.fields} onChange={edit.setFields} submitAttempted={submitAttempted} saved={saved} stockMoved={edit.stockMoved} />
            </PanelSection>
            <PhotoGallery gallery={edit.gallery} onChange={edit.setGallery} productName={edit.validName} submitAttempted={submitAttempted} upload={upload} />
          </ProductColumns>
        </ProductFieldset>

        <SaveBar
          saveId={EDIT_SAVE_ID}
          saveLabel="Guardar cambios"
          savingLabel="Guardando…"
          status={`Sin guardar: ${unsavedList}`}
          progress={edit.progress}
          problem={edit.problem}
          secondary={{ label: 'Descartar', danger: true, onClick: () => setDiscarding(true) }}
          hidden={!edit.dirty}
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
            {edit.unsure && <p>Lo que ya se guardó queda.</p>}
          </>
        }
        confirmLabel="Descartar"
        cancelLabel="Seguir editando"
        onConfirm={edit.discard}
        onClose={() => setDiscarding(false)}
      />
      <ConfirmDialog
        {...leaving.dialog}
        title="¿Salir sin guardar?"
        message={<p>Los cambios que hiciste en esta pantalla se pierden.</p>}
        confirmLabel="Salir sin guardar"
        cancelLabel="Seguir editando"
      />
    </>
  );
}
