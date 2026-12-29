import CloseIcon from '@/components/icons/CloseIcon';

type Props = {
  id: string;
  /** Lo que dice un lector de pantalla. */
  label: string;
  placeholder: string;
  maxLength: number;
  value: string;
  onChange: (value: string) => void;
  /** La "×": borra lo escrito y saca la búsqueda. */
  onClear: () => void;
  /** Cuánto mide en su barra. */
  className: string;
};

/** Un buscador con su "×". Cuándo se busca lo decide cada barra. */
export default function SearchInput({ id, label, placeholder, maxLength, value, onChange, onClear, className }: Props) {
  return (
    <div className={`relative min-w-0 md:flex-1 ${className}`}>
      {/* Sin la "×" nativa: en el catálogo borraría el texto sin aplicar la búsqueda, y la propia se ve igual en todos los navegadores. */}
      {/* 16 px en el celular: con menos, iOS acerca la página al enfocar el campo. */}
      <input
        id={id}
        type="search"
        enterKeyHint="search"
        autoComplete="off"
        aria-label={label}
        placeholder={placeholder}
        maxLength={maxLength}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className={`h-11 w-full min-w-0 rounded-scaps border border-scaps-border-input bg-scaps-sunken pl-3.5 text-base text-scaps-text md:text-sm ${value ? 'pr-11' : 'pr-3.5'} placeholder:text-scaps-text-muted [&::-webkit-search-cancel-button]:appearance-none`}
      />
      {value !== '' && (
        <button
          type="button"
          aria-label="Borrar la búsqueda"
          onClick={onClear}
          className="absolute inset-y-0 right-0 flex w-11 items-center justify-center rounded-scaps text-scaps-text-muted transition-colors hover:text-scaps-text"
        >
          <CloseIcon className="size-3" />
        </button>
      )}
    </div>
  );
}
