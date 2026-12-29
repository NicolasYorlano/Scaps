import type { ReactNode } from 'react';

/** Encima de una sección mientras se arrastra un archivo: dice que se puede soltar ahí. */
export default function DropOverlay({ children }: { children: ReactNode }) {
  return (
    <div className="pointer-events-none absolute -inset-2 flex items-center justify-center rounded-scaps border-2 border-dashed border-scaps-edit bg-scaps-card/85 sm:-inset-3">
      <p className="rounded-full bg-scaps-card-highlight px-5 py-2.5 text-base font-medium text-scaps-text">{children}</p>
    </div>
  );
}
