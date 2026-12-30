import { Injectable, Logger, type OnModuleInit } from '@nestjs/common';
import { readFrontendUrl } from '../common/frontend-url';
import { buildMime, type Mail } from './mime';

const TOKEN_URL = 'https://oauth2.googleapis.com/token';
const SEND_URL = 'https://gmail.googleapis.com/gmail/v1/users/me/messages/send';
const TIMEOUT_MS = 10_000;

/** Los correos que manda Scaps. Salen de su Gmail y por HTTPS: Render no deja usar SMTP. */
@Injectable()
export class MailService implements OnModuleInit {
  private readonly logger = new Logger(MailService.name);
  private readonly credentials = readCredentials();

  // Si Google anuló el permiso, ninguna pantalla lo muestra: tiene que quedar en el log.
  onModuleInit(): void {
    if (this.credentials) {
      this.getAccessToken().catch((error: unknown) => this.logger.error(`Los correos no van a salir: ${describeError(error)}`));
    }
  }

  async send(mail: Mail): Promise<void> {
    if (!this.credentials) {
      this.logger.log(`Sin las GMAIL_*, el correo no sale. Era este:\n\nPara: ${mail.to}\nAsunto: ${mail.subject}\n\n${mail.text}\n`);
      return;
    }

    await postToGoogle(SEND_URL, {
      headers: { authorization: `Bearer ${await this.getAccessToken()}`, 'content-type': 'application/json' },
      body: JSON.stringify({ raw: Buffer.from(buildMime(mail)).toString('base64url') }),
    });
  }

  // El refresh token no manda correos: se cambia por un permiso que dura una hora.
  private async getAccessToken(): Promise<string> {
    const { access_token } = await postToGoogle<{ access_token: string }>(TOKEN_URL, {
      body: new URLSearchParams({ ...this.credentials, grant_type: 'refresh_token' }),
    });
    return access_token;
  }
}

async function postToGoogle<T>(url: string, init: RequestInit): Promise<T> {
  const response = await fetch(url, { ...init, method: 'POST', signal: AbortSignal.timeout(TIMEOUT_MS) });
  const body = await response.text();
  if (!response.ok) {
    throw new Error(`Google respondió ${response.status}: ${body.replace(/\s+/g, ' ').slice(0, 300)}`);
  }
  return JSON.parse(body) as T;
}

/** El motivo de un error, para el log. fetch lo deja en cause. */
export function describeError(error: unknown): string {
  return String((error as Error).cause ?? error);
}

// null: en una computadora de desarrollo se puede trabajar sin ellas. Afuera de localhost son
// obligatorias, así un enlace nunca termina en el log de producción.
function readCredentials() {
  const { GMAIL_CLIENT_ID: client_id, GMAIL_CLIENT_SECRET: client_secret, GMAIL_REFRESH_TOKEN: refresh_token } = process.env;
  if (client_id && client_secret && refresh_token) {
    return { client_id, client_secret, refresh_token };
  }

  const missing = ['GMAIL_CLIENT_ID', 'GMAIL_CLIENT_SECRET', 'GMAIL_REFRESH_TOKEN'].filter((name) => !process.env[name]);
  if (missing.length === 3 && new URL(readFrontendUrl()).hostname === 'localhost') {
    return null;
  }
  throw new Error(`Falta configurar ${missing.join(', ')} (ver apps/api/.env.example).`);
}
