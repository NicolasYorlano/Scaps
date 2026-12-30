import { Injectable, Logger, ServiceUnavailableException, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import type { GoogleDto } from './dto/google.dto';

const TOKEN_URL = 'https://oauth2.googleapis.com/token';
const TIMEOUT_MS = 10_000;

export interface GoogleIdentity {
  // El identificador fijo de la cuenta de Google. El email puede cambiar.
  googleId: string;
  email: string;
  // Si Google garantiza que el email es de la persona: lo hace con los de Gmail
  // y con los de una organización que los administra con Google.
  ownsEmail: boolean;
  nombre: string;
  apellido: string;
}

// Lo que se usa del id_token. hd es la organización, si la cuenta es de una.
interface GoogleClaims {
  sub?: string;
  email?: string;
  email_verified?: boolean | string;
  hd?: string;
  name?: string;
  given_name?: string;
  family_name?: string;
}

interface TokenResponse {
  id_token?: string;
  error?: string;
  error_description?: string;
}

// Lo que la API le pide a Google, en un solo lugar.
@Injectable()
export class GoogleService {
  private readonly logger = new Logger(GoogleService.name);
  private readonly credentials = readCredentials();

  constructor(private readonly jwt: JwtService) {}

  // Quién es la persona, a partir del código con el que volvió de Google.
  async identify(dto: GoogleDto): Promise<GoogleIdentity> {
    const claims = await this.exchangeCode(dto);

    // Google documenta email_verified de las dos formas: true y "true".
    if (!claims?.sub || !claims.email || String(claims.email_verified) !== 'true') {
      throw rejected();
    }

    const { sub, hd, name, given_name, family_name } = claims;
    // Como en los DTO: es la forma en que se guardan todos los emails.
    const email = claims.email.toLowerCase();
    return {
      googleId: sub,
      email,
      ownsEmail: email.endsWith('@gmail.com') || Boolean(hd),
      // Una cuenta de Google puede no tener nombre: queda lo de antes de la @.
      nombre: given_name || name || email.split('@')[0],
      apellido: family_name ?? '',
    };
  }

  private async exchangeCode(dto: GoogleDto): Promise<GoogleClaims | null> {
    const { id_token, error, error_description } = await this.requestToken(dto);

    // Se lee sin verificar la firma: llega directo de Google por HTTPS, no lo
    // trae el navegador.
    if (id_token) {
      return this.jwt.decode<GoogleClaims | null>(id_token);
    }

    // El código venció, ya se usó o es inventado.
    if (error === 'invalid_grant') {
      throw rejected();
    }

    // El resto no es culpa de la persona: es la configuración de Scaps en Google
    // o en las variables de entorno.
    this.logger.error(`Google rechazó el pedido: ${error} (${error_description})`);
    throw unavailable();
  }

  private async requestToken({ code, code_verifier, redirect_uri }: GoogleDto): Promise<TokenResponse> {
    try {
      const response = await fetch(TOKEN_URL, {
        method: 'POST',
        body: new URLSearchParams({ ...this.credentials, grant_type: 'authorization_code', code, code_verifier, redirect_uri }),
        signal: AbortSignal.timeout(TIMEOUT_MS),
      });
      return (await response.json()) as TokenResponse;
    } catch (error) {
      // fetch deja el motivo real en cause. Ni el código ni el secreto van al log.
      this.logger.error(`No se pudo hablar con Google: ${String((error as Error).cause ?? error)}`);
      throw unavailable();
    }
  }
}

// Se leen al levantar la app, como JWT_SECRET en AuthModule: si falta alguna, el
// arranque se corta diciendo cuál.
function readCredentials() {
  const { GOOGLE_CLIENT_ID: client_id, GOOGLE_CLIENT_SECRET: client_secret } = process.env;
  if (!client_id || !client_secret) {
    const missing = ['GOOGLE_CLIENT_ID', 'GOOGLE_CLIENT_SECRET'].filter((name) => !process.env[name]);
    throw new Error(`Falta configurar ${missing.join(' y ')} (ver apps/api/.env.example).`);
  }
  return { client_id, client_secret };
}

function rejected() {
  return new UnauthorizedException('No pudimos verificar tu cuenta de Google. Volvé a intentar'); /* 401 */
}

function unavailable() {
  return new ServiceUnavailableException('No pudimos comunicarnos con Google. Volvé a intentar en un momento'); /* 503 */
}
