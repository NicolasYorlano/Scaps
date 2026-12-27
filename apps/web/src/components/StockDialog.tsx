import { useEffect, useId, useRef, useState, type FormEvent, type KeyboardEvent, type SyntheticEvent } from 'react';
import {dialogActionsClassName, dialogButtonClassName, dialogCancelClassName, dialogClassName, dialogTitleClassName} from './ConfirmDialog';
import FormAlert from './FormAlert';
import ProductSummary from './ProductSummary';
import SubmitButton from './SubmitButton';
import { useApiQuery } from '../hooks/useApi';
import { api, toApiError } from '../lib/api';
import { formatThousands } from '../lib/catalog-filters';
import { focusField, isTouchScreen } from '../lib/forms';
import { parseStockInput } from '../lib/product-fields';
import type { ProductDetail } from '../types/product';

// Las cantidades con las que se suele reponer.
const QUICK_ADD = [5, 10, 20];

type Props = {
  product: ProductDetail;
  /** Guarda: el diálogo queda abierto hasta que termina. Si rechaza, muestra el error. */
  onSave: (stock: number) => Promise<unknown>;
  onClose: () => void;
};

/** "Ahora hay 3: sumás 20", para que se note si se escribió lo que llegó y no el total. */
function stockSummary(current: number, next: number | null): string {
  const now = current === 0 ? 'Ahora no hay' : `Ahora hay ${formatThousands(String(current))}`;
  if (next === null || next === current) return now;
  const difference = formatThousands(String(Math.abs(next - current)));
  return `${now}: ${next > current ? 'sumás' : 'sacás'} ${difference}`;
}

/** Cambia el stock sin entrar a editar. Se monta para abrirlo. */
export default function StockDialog({ product, onSave, onClose }: Props) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  const fieldId = useId();
  const messageId = useId();

  // El número del listado puede ser viejo: baja con cada compra. Se lee al abrir y otra vez al guardar.
  const path = `/admin/products/${product.id}`;
  const { data, error: loadError, reload } = useApiQuery<ProductDetail>(path);
  // Lo que se leyó al guardar, si había cambiado.
  const [latest, setLatest] = useState<number | null>(null);
  const current = latest ?? data?.stock ?? null;

  // null: todavía no se tocó, y va lo que hay.
  const [text, setText] = useState<string | null>(null);
  const [submitAttempted, setSubmitAttempted] = useState(false);
  const [saving, setSaving] = useState(false);
  const [messages, setMessages] = useState<string[] | null>(null);

  const value = text ?? (current === null ? '' : String(current));
  const parsed = parseStockInput(value);
  const fieldError = submitAttempted ? parsed.error : null;
  const unchanged = parsed.value === current;

  useEffect(() => {
    dialogRef.current?.showModal();
    // En el celular, el teclado taparía el diálogo apenas aparece.
    focusField(isTouchScreen() ? titleId : fieldId);
  }, [titleId, fieldId]);

  // Con el número ya elegido, escribir lo reemplaza.
  useEffect(() => {
    const field = document.getElementById(fieldId);
    if (data && field instanceof HTMLInputElement && field === document.activeElement) field.select();
  }, [data, fieldId]);

  function add(amount: number) {
    setText(String((parsed.value ?? current ?? 0) + amount));
  }

  function retry() {
    reload();
    // El botón desaparece al reintentar: el foco va al título en vez de perderse.
    focusField(titleId);
  }

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (saving || current === null || unchanged) return; // aria-disabled no frena el envío
    setSubmitAttempted(true);
    if (parsed.value === null) {
      focusField(fieldId);
      return;
    }

    setSaving(true);
    setMessages(null);
    try {
      const { stock } = await api.get<ProductDetail>(path);
      if (stock !== current) {
        setLatest(stock);
        setText(value); // lo escrito queda, aunque no se haya tocado
        setMessages([`El stock cambió mientras tanto: ahora hay ${formatThousands(String(stock))}. Revisá el total y volvé a guardar.`]);
        focusField(fieldId);
        return;
      }
      await onSave(parsed.value);
      dialogRef.current?.close();
    } catch (error) {
      setMessages(toApiError(error).messages);
    } finally {
      setSaving(false);
    }
  }

  // Mientras guarda, Esc no cierra: las dos trabas de ConfirmDialog.
  function handleCancel(event: SyntheticEvent) {
    if (saving) event.preventDefault();
  }

  function handleKeyDown(event: KeyboardEvent) {
    if (saving && event.key === 'Escape') event.preventDefault();
  }

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={titleId}
      onCancel={handleCancel}
      onKeyDown={handleKeyDown}
      onClose={onClose}
      className={dialogClassName}
    >
      <h2 id={titleId} tabIndex={-1} className={`${dialogTitleClassName} outline-none`}>
        Cambiar stock
      </h2>
      <div className="mt-4">
        {/* Sin el stock: el del listado puede ser viejo, y el de ahora va debajo del campo. */}
        <ProductSummary product={product} showStock={false} />
      </div>

      <form noValidate onSubmit={(e) => void handleSubmit(e)}>
        {loadError ? (
          <div className="mt-5 flex flex-col items-start gap-3">
            <FormAlert messages={loadError.messages} />
            <button type="button" onClick={retry} className={`${dialogButtonClassName} ${dialogCancelClassName}`}>
              Reintentar
            </button>
          </div>
        ) : (
          <div className="mt-5 flex flex-col gap-1.5">
            <label htmlFor={fieldId} className="text-xs font-medium tracking-[0.06em] text-scaps-text-muted uppercase">
              Unidades en total
            </label>
            <div className="flex flex-wrap gap-2">
              <input
                id={fieldId}
                inputMode="numeric"
                autoComplete="off"
                value={value}
                onChange={(e) => setText(e.target.value)}
                // readOnly y no disabled mientras se lee o se guarda: conserva el foco.
                readOnly={current === null || saving}
                aria-invalid={fieldError ? true : undefined}
                aria-describedby={messageId}
                className={`h-12 w-28 min-w-0 flex-1 rounded-scaps border ${fieldError ? 'border-scaps-error' : 'border-scaps-border-input'} bg-scaps-sunken px-3.5 text-lg text-scaps-text tabular-nums`}
              />
              {QUICK_ADD.map((amount) => (
                <button
                  key={amount}
                  type="button"
                  disabled={current === null || saving}
                  aria-label={`+${amount} unidades`}
                  onClick={() => add(amount)}
                  className="h-12 min-w-14 rounded-scaps border border-scaps-border-input px-3 text-sm font-medium text-scaps-text-secondary tabular-nums transition-colors hover:border-scaps-border-primary hover:bg-scaps-card-highlight hover:text-scaps-text-on-primary disabled:border-scaps-border disabled:text-scaps-text-annotation"
                >
                  +{amount}
                </button>
              ))}
            </div>
            {fieldError ? (
              <p id={messageId} role="alert" className="text-xs font-medium text-scaps-error">
                {fieldError}
              </p>
            ) : (
              <p id={messageId} role="status" className="text-sm text-scaps-text-secondary tabular-nums">
                {current === null ? 'Viendo cuántas hay…' : stockSummary(current, parsed.value)}
              </p>
            )}
          </div>
        )}

        {messages && (
          <div className="mt-5">
            <FormAlert messages={messages} />
          </div>
        )}

        <div className={dialogActionsClassName}>
          <button
            type="button"
            aria-disabled={saving}
            onClick={() => {
              if (!saving) dialogRef.current?.close();
            }}
            className={`${dialogButtonClassName} ${dialogCancelClassName}`}
          >
            Cancelar
          </button>
          <SubmitButton filled loading={saving} loadingLabel="Guardando…" disabled={current === null || unchanged}>
            Guardar
          </SubmitButton>
        </div>
      </form>
    </dialog>
  );
}
