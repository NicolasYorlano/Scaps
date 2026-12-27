/** Flecha de los enlaces que abren otra pestaña. El tamaño lo pone quien lo usa, con `className`. */
export default function ExternalIcon({ className = '' }: { className?: string }) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 16 16"
      className={`fill-none stroke-current stroke-[1.25] ${className}`}
    >
      <path d="M4.5 11.5l7-7M5.75 4.5h5.75v5.75" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}
