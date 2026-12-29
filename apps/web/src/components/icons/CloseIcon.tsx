/** La "×" de cerrar o borrar. El tamaño lo pone quien lo usa, con `className`. */
export default function CloseIcon({ className = '' }: { className?: string }) {
  return (
    <svg aria-hidden="true" viewBox="0 0 12 12" className={`fill-none stroke-current stroke-[1.5] ${className}`}>
      <path d="M2.5 2.5l7 7M9.5 2.5l-7 7" strokeLinecap="round" />
    </svg>
  );
}
