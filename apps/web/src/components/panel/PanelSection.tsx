import type { ReactNode } from 'react';

type Props = {
  id: string;
  title: string;
  /** A la derecha del título: una cantidad, un botón. */
  aside?: ReactNode;
  children: ReactNode;
};

/** Una parte de la pantalla de un producto del panel, en su recuadro. */
export default function PanelSection({ id, title, aside, children }: Props) {
  return (
    <section aria-labelledby={id} className="min-w-0 rounded-scaps border border-scaps-border bg-scaps-card p-4 sm:p-6">
      <div className={`mb-4 flex items-center justify-between gap-4 ${aside ? 'min-h-11' : ''}`}>
        {/* tabIndex -1: recibe el foco si el botón que lo tenía desaparece. */}
        <h2 id={id} tabIndex={-1} className="text-lg font-medium text-scaps-text outline-none">
          {title}
        </h2>
        {aside}
      </div>
      {children}
    </section>
  );
}
