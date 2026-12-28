type Props = {
  title: string;
};

// Misma forma que el formulario cargado: nada salta cuando llega.
export default function ProductFormSkeleton({ title }: Props) {
  return (
    <div className="h-fit w-full max-w-180 rounded-scaps border border-scaps-border bg-scaps-card p-6 sm:p-8">
      <h1 className="font-display text-heading text-scaps-text">{title}</h1>
      <div aria-hidden="true" className="mt-6 flex flex-col gap-4 motion-safe:animate-pulse">
        {Array.from({ length: 4 }, (_, i) => (
          <div key={i} className="flex flex-col gap-1.5">
            <div className="h-3 w-20 rounded-full bg-scaps-placeholder" />
            <div className="h-11 rounded-scaps bg-scaps-placeholder" />
          </div>
        ))}
      </div>
    </div>
  );
}
