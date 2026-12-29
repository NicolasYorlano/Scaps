import { create } from 'zustand';

type ToastContent = {
  message: string;
  /** Abre en otra pestaña. */
  link?: { to: string; label: string };
  /** Algo falló: no se va solo. */
  error?: boolean;
};

export type Toast = ToastContent & { id: number };

type ToastStore = {
  toast: Toast | null;
  /** De a uno: el nuevo reemplaza al que estaba. */
  show: (content: ToastContent) => void;
  dismiss: () => void;
};

// Los avisos breves con el resultado de una acción del panel. Los dibuja components/panel/Toaster.tsx.
export const useToastStore = create<ToastStore>((set, get) => ({
  toast: null,
  show: (content) => set({ toast: { ...content, id: (get().toast?.id ?? 0) + 1 } }),
  dismiss: () => set({ toast: null }),
}));
