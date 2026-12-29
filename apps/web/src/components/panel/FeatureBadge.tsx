import type { ReactNode } from 'react';

/** El cartel amarillo del panel: el producto destacado y la foto de portada. */
export default function FeatureBadge({ className = '', children }: { className?: string; children: ReactNode }) {
  return (
    <span
      className={`rounded-full border border-scaps-page/15 bg-scaps-feature px-2 py-0.5 text-[11px] leading-4 font-medium tracking-wider whitespace-nowrap text-scaps-page uppercase ${className}`}
    >
      {children}
    </span>
  );
}
