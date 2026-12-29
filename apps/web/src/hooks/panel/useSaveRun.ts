import { useEffect, useRef, useState } from 'react';
import { sentence, toApiError } from '@/lib/api';
import { focusField } from '@/lib/forms';
import type { ProductFieldsValues } from '@/lib/panel/product-fields';
import { keptPhotos, type Gallery } from '@/lib/panel/product-images';
import type { ModelEdit } from '@/lib/panel/product-model';
import { SaveStopped } from '@/lib/panel/save-stopped';
import type { CurrentUpload, SaveProgress } from '@/lib/panel/uploads';

type Options = {
  /** El botón principal: recibe el foco mientras se guarda. */
  saveId: string;
  /** Lo que dice la barra al empezar. */
  startText: string;
  /** Lo primero que falta completar; null si no falta nada. */
  invalidId: string | null;
  model: ModelEdit;
  gallery: Gallery;
};

type Run = {
  /** null: hay algo sin completar. */
  values: ProductFieldsValues | null;
  /** El guardado en sí. Con `signal` cortada, lo que falta no sigue. */
  task: (values: ProductFieldsValues, signal: AbortSignal) => Promise<void>;
  /** Se frenó: por qué. */
  onStopped: (reason: SaveStopped) => void;
};

/** El guardado del alta y de la edición: uno a la vez, qué se está haciendo y por qué se frenó. */
export function useSaveRun({ saveId, startText, invalidId, model, gallery }: Options) {
  const [submitAttempted, setSubmitAttempted] = useState(false);
  // Qué se está haciendo: lo dice la barra. null mientras no se guarda.
  const [progress, setProgress] = useState<SaveProgress | null>(null);
  // Por qué se frenó el último guardado.
  const [stopped, setStopped] = useState<SaveStopped | null>(null);

  // El guardado en curso: con un doble clic no empieza otro, y al salir de la pantalla se corta.
  const running = useRef<AbortController | null>(null);
  useEffect(() => () => running.current?.abort(), []);

  // Lo que falló ya no importa si se sacó el archivo que no subió.
  const failedFile = stopped?.file ?? null;
  if (failedFile !== null && ![model.picked, ...keptPhotos(gallery)].some((item) => item?.file === failedFile)) setStopped(null);

  const missing = submitAttempted && invalidId !== null ? 'Revisá lo que está marcado en rojo.' : null;
  const upload: CurrentUpload | null = failedFile ? { file: failedFile, failed: true } : progress?.file ? { file: progress.file, failed: false } : null;

  /** Como si no se hubiera intentado guardar. */
  function clear() {
    setSubmitAttempted(false);
    setStopped(null);
  }

  /** Empieza a guardar, si no hay un guardado en curso. Si falta completar algo, solo lo marca y lleva el foco ahí. */
  async function start({ values, task, onStopped }: Run) {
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
    setProgress({ text: startText });
    // Los campos se traban mientras se guarda: el foco va al botón en vez de perderse.
    focusField(saveId);

    try {
      await task(values, run.signal);
    } catch (error) {
      const reason = error instanceof SaveStopped ? error : new SaveStopped(sentence(toApiError(error).message));
      setStopped(reason);
      onStopped(reason);
    } finally {
      running.current = null;
      setProgress(null);
    }
  }

  return {
    submitAttempted,
    saving: progress !== null,
    progress: progress?.text ?? null,
    setProgress,
    stopped,
    /** Lo que dice la barra en rojo: por qué se frenó o, si no, que falta completar algo. */
    problem: stopped?.message ?? missing,
    /** El archivo que se está subiendo, o el que no se pudo subir. */
    upload,
    clear,
    start,
  };
}
