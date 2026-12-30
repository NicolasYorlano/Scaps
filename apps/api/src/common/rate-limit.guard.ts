import { HttpException, HttpStatus, Injectable } from '@nestjs/common';
import { normalizeIp, ThrottlerGuard } from '@nestjs/throttler';
import type { Request } from 'express';

const MESSAGE = 'Demasiados intentos seguidos. Esperá un minuto y volvé a intentar';

/** Frena a quien pasa el límite de peticiones. Los topes están en AppModule y en cada @Throttle. */
@Injectable()
export class RateLimitGuard extends ThrottlerGuard {
  // En producción req.ip es la del proxy, la misma para todos. La de cada persona viene en esta
  // cabecera: la escribe Cloudflare y no se puede falsificar, como sí X-Forwarded-For.
  protected getTracker(req: Request): Promise<string> {
    return Promise.resolve(normalizeIp(req.get('cf-connecting-ip') ?? req.ip ?? ''));
  }

  // El error de la librería viene en inglés y sin el campo `error` que pide el contrato.
  protected throwThrottlingException(): Promise<void> {
    const status = HttpStatus.TOO_MANY_REQUESTS;
    throw new HttpException(HttpException.createBody(MESSAGE, 'Too Many Requests', status), status);
  }
}
