/**
 * Un comprobante y no un tilde: un tilde se lee como "pago aprobado", y no hubo pago.
 * El tamaño lo pone quien lo usa, con `className`.
 */
export default function ReceiptIcon({ className = '' }: { className?: string }) {
  return (
    <svg aria-hidden="true" viewBox="0 0 16 16" className={`fill-none stroke-current stroke-[1.25] ${className}`}>
      <path
        d="M3.5 1.75h9v12.5l-1.5-1-1.5 1-1.5-1-1.5 1-1.5-1-1.5 1zM5.75 5h4.5M5.75 7.5h4.5M5.75 10h2.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}
