/** Tilde de lo que ya salió bien, como un archivo que terminó de subir. El tamaño lo pone quien lo usa, con `className`. */
export default function CheckIcon({ className = '' }: { className?: string }) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 16 16"
      className={`fill-none stroke-current stroke-[1.5] ${className}`}
    >
      <path d="M3 8.5l3.25 3.25L13 5" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}
