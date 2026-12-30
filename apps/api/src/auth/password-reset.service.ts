import { createHash, randomBytes } from 'node:crypto';
import { Injectable, Logger, UnauthorizedException } from '@nestjs/common';
import bcrypt from 'bcryptjs';
import { readFrontendUrl } from '../common/frontend-url';
import { describeError, MailService } from '../mail/mail.service';
import { PrismaService } from '../prisma/prisma.service';
import { SALT_ROUNDS } from './auth.service';
import type { ResetPasswordDto } from './dto/reset-password.dto';
import { passwordResetEmail } from './password-reset-email';

const LINK_TTL_MS = 30 * 60_000;
// Un correo por cuenta en este tiempo: así nadie llena una casilla ajena, aunque cambie de IP.
// Con menos de 3 minutos, una sola cuenta podría gastar los 500 correos por día que deja mandar Gmail.
const RESEND_WAIT_MS = 5 * 60_000;

/** Recuperar la contraseña: manda un enlace por correo y, con él, guarda la nueva. El admin no lo usa: la suya sale del seed. */
@Injectable()
export class PasswordResetService {
  private readonly logger = new Logger(PasswordResetService.name);
  private readonly frontendUrl = readFrontendUrl();

  constructor(
    private readonly prisma: PrismaService,
    private readonly mail: MailService,
  ) {}

  // Nadie espera el envío: si se notara cuánto tarda, se sabría qué emails tienen cuenta.
  requestLink(email: string): void {
    this.sendLink(email).catch((error: unknown) => this.logger.error(`No se pudo mandar el enlace: ${describeError(error)}`));
  }

  private async sendLink(email: string): Promise<void> {
    const now = Date.now();
    const token = randomBytes(32).toString('base64url');
    const recuperacion_hash = hashToken(token);

    // Con las condiciones en el mismo UPDATE, dos pedidos a la vez mandan un solo correo.
    const { count } = await this.prisma.usuario.updateMany({
      where: {
        email,
        es_admin: false,
        OR: [{ recuperacion_en: null }, { recuperacion_en: { lt: new Date(now - RESEND_WAIT_MS) } }],
      },
      data: { recuperacion_hash, recuperacion_en: new Date(now) },
    });
    if (count === 0) {
      return;
    }

    try {
      await this.mail.send({ to: email, ...passwordResetEmail(this.linkFor(token)) });
    } catch (error) {
      // La espera se da por cumplida. El enlace no se anula: si Google tardó en contestar, el correo pudo haber salido.
      await this.prisma.usuario.updateMany({
        where: { recuperacion_hash },
        data: { recuperacion_en: new Date(now - RESEND_WAIT_MS) },
      });
      throw error;
    }
  }

  async reset({ token, password }: ResetPasswordDto): Promise<void> {
    const where = {
      recuperacion_hash: hashToken(token),
      recuperacion_en: { gt: new Date(Date.now() - LINK_TTL_MS) },
      es_admin: false,
    };

    // Primero se mira el enlace: el hash de la contraseña es lento a propósito.
    if ((await this.prisma.usuario.count({ where })) === 0) {
      throw deadLink();
    }
    const hash = await bcrypt.hash(password, SALT_ROUNDS);

    // Y otra vez en el UPDATE: si llega dos veces a la vez, vale una sola.
    const { count } = await this.prisma.usuario.updateMany({
      where,
      data: { password: hash, recuperacion_hash: null, recuperacion_en: null, sesiones_desde: new Date() },
    });
    if (count === 0) {
      throw deadLink();
    }
  }

  // Lo que va después del # no llega a ningún servidor: el código no queda en registros ajenos.
  private linkFor(token: string): string {
    const url = new URL('/restablecer', this.frontendUrl);
    url.hash = `token=${token}`;
    return url.href;
  }
}

// En la base va solo la huella: con ella no se puede armar el enlace.
function hashToken(token: string): string {
  return createHash('sha256').update(token).digest('hex');
}

function deadLink() {
  return new UnauthorizedException('El enlace venció o ya se usó'); /* 401 */
}
