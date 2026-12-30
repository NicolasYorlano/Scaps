import { ConflictException, Injectable, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { Prisma, type Usuario } from '@prisma/client';
import bcrypt from 'bcryptjs';
import { isPrismaError } from '../prisma/prisma-errors';
import { PrismaService } from '../prisma/prisma.service';
import type { GoogleDto } from './dto/google.dto';
import type { LoginDto } from './dto/login.dto';
import type { RegisterDto } from './dto/register.dto';
import { GoogleService, type GoogleIdentity } from './google.service';
import { toUserResponse, type UserResponse } from './user-response';

// Costo del hash. Cada ronda duplica el trabajo: 10 son ~100ms, suficiente
// para encarecer una fuerza bruta sin que el registro se sienta lento.
export const SALT_ROUNDS = 10;

// Hash de descarte, generado con el mismo costo que los reales. Se compara
// contra él cuando el email no existe: sin eso, ese camino responde ~75ms más
// rápido que el de clave incorrecta, y esa diferencia alcanza para averiguar
// qué emails están registrados. Generarlo (no fijarlo como string) lo mantiene
// sincronizado si SALT_ROUNDS cambia.
const DUMMY_HASH = bcrypt.hashSync('no-importa', SALT_ROUNDS);

// Vencimiento del token, fijado por el contrato. No es configuración por
// entorno: vale lo mismo en local que en producción.
const TOKEN_EXPIRATION = '2h';

// Lo que devuelven register y login, según el contrato.
export interface AuthResult {
  user: UserResponse;
  token: string;
}

@Injectable()
export class AuthService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly jwt: JwtService,
    private readonly googleService: GoogleService,
  ) {}

  async register(dto: RegisterDto): Promise<AuthResult> {
    const password = await bcrypt.hash(dto.password, SALT_ROUNDS);

    try {
      const usuario = await this.prisma.usuario.create({
        data: {
          email: dto.email,
          password,
          nombre: dto.nombre,
          apellido: dto.apellido,
        },
      });
      return this.buildResult(usuario);
    } catch (error) {
      // P2002 = violación de índice único, email ya registrado. Se pregunta
      // insertando, no con un findUnique previo: entre "¿existe?" y "creá" hay
      // una ventana en la que otro request puede insertar el mismo email.
      if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === 'P2002'
      ) {
        throw new ConflictException('El email ya está registrado'); /* 409 */
      }
      throw error;
    }
  }

  async login(dto: LoginDto): Promise<AuthResult> {
    const usuario = await this.prisma.usuario.findUnique({
      where: { email: dto.email },
    });

    // Fuera del if a propósito: adentro, el || cortocircuitaría y el compare no
    // correría cuando el email no existe. Así los dos caminos tardan lo mismo.
    const passwordOk = await bcrypt.compare(
      dto.password,
      usuario?.password ?? DUMMY_HASH,
    );

    // Un solo error para los dos casos (email inexistente y clave incorrecta):
    // distinguirlos convierte al login en un oráculo para averiguar qué emails
    // están registrados.
    //
    // Una cuenta de Google no tiene contraseña y se comparó contra el hash de
    // descarte: sin mirar eso, 'no-importa' abriría cualquiera de ellas.
    if (!usuario?.password || !passwordOk) {
      throw new UnauthorizedException('Credenciales inválidas'); /* 401 */
    }

    return this.buildResult(usuario);
  }

  // Con Google, ingresar y crear la cuenta son lo mismo: si no existe, se crea.
  async google(dto: GoogleDto): Promise<AuthResult> {
    const identity = await this.googleService.identify(dto);
    let usuario: Usuario;
    try {
      usuario = await this.findOrCreateByGoogle(identity);
    } catch (error) {
      // Dos primeros ingresos simultáneos chocan al crear la cuenta (P2002). Ya
      // existe, alcanza con volver a buscarla.
      if (!isPrismaError(error, 'P2002')) {
        throw error;
      }
      usuario = await this.findOrCreateByGoogle(identity);
    }
    return this.buildResult(usuario);
  }

  private async findOrCreateByGoogle({ googleId, email, ownsEmail, nombre, apellido }: GoogleIdentity): Promise<Usuario> {
    const usuario =
      (await this.prisma.usuario.findUnique({ where: { google_id: googleId } })) ??
      (await this.prisma.usuario.findUnique({ where: { email } }));

    if (!usuario) {
      return this.prisma.usuario.create({ data: { email, google_id: googleId, nombre, apellido } });
    }

    // Una cuenta de admin entra solo con contraseña.
    if (usuario.es_admin) {
      throw passwordRequired();
    }
    if (usuario.google_id === googleId) {
      return usuario;
    }
    if (usuario.google_id !== null) {
      throw new ConflictException('Ese email ya está en uso en otra cuenta'); /* 409 */
    }
    if (!ownsEmail) {
      throw passwordRequired();
    }

    // Entra a la cuenta que ya existía, y la contraseña se anula: el registro no
    // comprueba de quién es el email, así que la pudo haber elegido otra persona.
    // También se cierran las sesiones que se hayan abierto con ella.
    return this.prisma.usuario.update({
      where: { id: usuario.id },
      data: { google_id: googleId, password: null, sesiones_desde: new Date() },
    });
  }

  // El token lleva solo el id: todo lo demás se lee de la base en cada request
  // autenticado, así no queda una copia vieja de es_admin viajando 2 horas.
  private async buildResult(usuario: Usuario): Promise<AuthResult> {
    const token = await this.jwt.signAsync(
      { sub: usuario.id },
      { expiresIn: TOKEN_EXPIRATION },
    );
    return { user: toUserResponse(usuario), token };
  }
}

function passwordRequired() {
  return new ConflictException('Ya tenés una cuenta con ese email. Ingresá con tu contraseña'); /* 409 */
}
