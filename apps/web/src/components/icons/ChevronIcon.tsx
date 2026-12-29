/** La punta hacia abajo de un desplegable. El tamaño lo pone quien lo usa, con `className`. */
export default function ChevronIcon({ className = '' }: { className?: string }) {
  return (
    <svg aria-hidden="true" viewBox="0 0 12 12" className={`fill-none stroke-current stroke-[1.5] ${className}`}>
      <path d="M2.5 4.5L6 8l3.5-3.5" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}
