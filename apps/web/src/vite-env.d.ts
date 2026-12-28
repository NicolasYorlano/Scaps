/// <reference types="vite/client" />

// Declarar las variables acá las tipa como string en vez de any.
interface ImportMetaEnv {
  readonly VITE_API_URL: string;
  /** Sin ella, el botón de Google no aparece. */
  readonly VITE_GOOGLE_CLIENT_ID?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
