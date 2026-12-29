/** Más y menos: cambiar el stock. El tamaño lo pone quien lo usa, con `className`. */
export default function StockIcon({ className = '' }: { className?: string }) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 16 16"
      className={`fill-none stroke-current stroke-[1.25] ${className}`}
    >
      <path d="M8 2v7M4.5 5.5h7M4.5 13h7" strokeLinecap="round" />
    </svg>
  );
}
