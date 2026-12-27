// Ocupa la pantalla entera cuando la app falla al dibujarse: ahí tampoco están la barra ni el pie.
// Los dos botones cargan la página de cero (por eso el inicio es un <a> y no un Link).
const buttonClassName =
  'flex h-12 items-center justify-center rounded-scaps border px-6 text-sm font-medium transition-colors hover:bg-scaps-card-highlight';

export default function AppError() {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center gap-4 bg-scaps-canvas px-6 py-12 text-center">
      <h1 className="font-display text-heading text-scaps-text">Algo salió mal</h1>
      <p role="alert" className="max-w-md text-sm text-scaps-text-secondary">
        No pudimos mostrar esta página. Volvé a cargarla o andá al inicio.
      </p>
      <div className="mt-2 flex flex-col gap-3 sm:flex-row">
        <button
          type="button"
          onClick={() => window.location.reload()}
          className={`${buttonClassName} border-scaps-border-primary text-scaps-text-on-primary`}
        >
          Volver a cargar
        </button>
        <a href="/" className={`${buttonClassName} border-scaps-border-input text-scaps-text-secondary`}>
          Ir al inicio
        </a>
      </div>
    </main>
  );
}
