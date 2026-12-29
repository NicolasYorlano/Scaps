/** La ruedita de lo que está en curso, del color del texto. El tamaño lo pone quien lo usa, con `className`. */
export default function Spinner({ className = 'size-3.5' }: { className?: string }) {
  return (
    <span
      aria-hidden="true"
      className={`shrink-0 animate-spin rounded-full border-2 border-current/30 border-t-current motion-reduce:animate-none ${className}`}
    />
  );
}
