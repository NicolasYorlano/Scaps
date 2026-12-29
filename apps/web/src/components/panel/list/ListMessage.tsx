import type { ReactNode } from 'react';
import { tableClassName } from './ProductTable';

type Props = {
  title: string;
  text?: string;
  alert?: boolean;
  children: ReactNode;
};

/** Un mensaje en lugar de la tabla: vacío o con error, siempre con una sola cosa para hacer. */
export default function ListMessage({ title, text, alert = false, children }: Props) {
  return (
    <div className={`mt-4 flex flex-col items-center gap-2 px-6 py-16 text-center ${tableClassName}`}>
      <h2 className="text-lg font-medium text-scaps-text">{title}</h2>
      {text && (
        <p role={alert ? 'alert' : undefined} className="max-w-md text-sm text-scaps-text-secondary">
          {text}
        </p>
      )}
      <div className="mt-3">{children}</div>
    </div>
  );
}
