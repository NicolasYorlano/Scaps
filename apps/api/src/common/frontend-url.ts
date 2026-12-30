// La dirección pública del front, para los enlaces que salen de la API. Se lee al
// levantar la app: si falta, el arranque se corta.
export function readFrontendUrl(): string {
  const url = process.env.FRONTEND_URL ?? '';
  if (!/^https?:\/\/./.test(url)) {
    throw new Error('Falta configurar FRONTEND_URL, con http:// o https:// adelante (ver apps/api/.env.example).');
  }
  return url;
}
