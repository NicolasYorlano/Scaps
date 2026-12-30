import { Body, Controller, Get, HttpCode, HttpStatus, Post, UseGuards } from '@nestjs/common';
import { Throttle } from '@nestjs/throttler';
import { AuthService, type AuthResult } from './auth.service';
import { CurrentUser } from './decorators/current-user.decorator';
import { ForgotPasswordDto } from './dto/forgot-password.dto';
import { GoogleDto } from './dto/google.dto';
import { LoginDto } from './dto/login.dto';
import { RegisterDto } from './dto/register.dto';
import { ResetPasswordDto } from './dto/reset-password.dto';
import { JwtAuthGuard } from './guards/jwt-auth.guard';
import { PasswordResetService } from './password-reset.service';
import type { UserResponse } from './user-response';

// Por minuto y por cliente. El hash de la contraseña es lento a propósito: sin tope, uno solo frena toda la API.
const SIGN_IN_LIMIT = { default: { limit: 10 } };

// Los DTOs se importan como valor (no `import type`): el ValidationPipe los
// necesita en tiempo de ejecución, y un import de tipo se borra al compilar.
@Controller('auth')
export class AuthController {
  constructor(
    private readonly auth: AuthService,
    private readonly passwordReset: PasswordResetService,
  ) {}

  @Post('register')
  @Throttle(SIGN_IN_LIMIT)
  register(@Body() dto: RegisterDto): Promise<AuthResult> {
    return this.auth.register(dto);
  }

  // Nest responde 201 a todo POST. El contrato pide 200 para login, que no
  // crea ningún recurso: sin este @HttpCode el login devuelve 201.
  @Post('login')
  @HttpCode(HttpStatus.OK)
  @Throttle(SIGN_IN_LIMIT)
  login(@Body() dto: LoginDto): Promise<AuthResult> {
    return this.auth.login(dto);
  }

  // 200 aunque cree la cuenta: para la persona es un ingreso, igual que login.
  @Post('google')
  @HttpCode(HttpStatus.OK)
  @Throttle(SIGN_IN_LIMIT)
  google(@Body() dto: GoogleDto): Promise<AuthResult> {
    return this.auth.google(dto);
  }

  // Responde lo mismo exista o no la cuenta: no revela quién está registrado.
  @Post('forgot-password')
  @HttpCode(HttpStatus.NO_CONTENT)
  @Throttle(SIGN_IN_LIMIT)
  forgotPassword(@Body() dto: ForgotPasswordDto): void {
    this.passwordReset.requestLink(dto.email);
  }

  @Post('reset-password')
  @HttpCode(HttpStatus.NO_CONTENT)
  @Throttle(SIGN_IN_LIMIT)
  resetPassword(@Body() dto: ResetPasswordDto): Promise<void> {
    return this.passwordReset.reset(dto);
  }

  // Devuelve el usuario actual. Todo el trabajo lo hizo el guard.
  @Get('me')
  @UseGuards(JwtAuthGuard)
  me(@CurrentUser() user: UserResponse): UserResponse {
    return user;
  }
}
