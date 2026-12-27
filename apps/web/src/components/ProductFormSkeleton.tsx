type Props = {
  /** El título, si ya se sabe (el alta). Sin él van las barras de Volver al panel y del nombre (la edición). */
  title?: string;
};

// Misma forma que el formulario cargado: nada salta cuando llega.
export default function ProductFormSkeleton({ title }: Props) {
  return (
    <div className="h-fit w-full max-w-180 rounded-scaps border border-scaps-border bg-scaps-card p-6 sm:p-8">
      {title && <h1 className="font-display text-heading text-scaps-text">{title}</h1>}
      <div aria-hidden="true" className="motion-safe:animate-pulse">
        {!title && (
          <>
            <div className="flex h-11 items-center">
              <div className="h-3 w-28 rounded-full bg-scaps-placeholder" />
            </div>
            <div className="mt-2 flex h-lh items-center font-display text-heading">
              <div className="h-6 w-2/3 rounded-full bg-scaps-placeholder" />
            </div>
          </>
        )}
        <div className="mt-6 flex flex-col gap-4">
          {Array.from({ length: 4 }, (_, i) => (
            <div key={i} className="flex flex-col gap-1.5">
              <div className="h-3 w-20 rounded-full bg-scaps-placeholder" />
              <div className="h-11 rounded-scaps bg-scaps-placeholder" />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
