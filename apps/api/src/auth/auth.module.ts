import { Module } from '@nestjs/common';
import { JwtModule } from '@nestjs/jwt';
import { MailModule } from '../mail/mail.module';
import { PrismaModule } from '../prisma/prisma.module';
import { AuthController } from './auth.controller';
import { AuthService } from './auth.service';
import { GoogleService } from './google.service';
import { AdminGuard } from './guards/admin.guard';
import { JwtAuthGuard } from './guards/jwt-auth.guard';
import { PasswordResetService } from './password-reset.service';

@Module({
  imports: [
    PrismaModule,
    MailModule,
    // registerAsync, no register: la fábrica corre al levantar la app, así que
    // un JWT_SECRET faltante rompe el arranque con un mensaje que dice qué
    // falta, en vez de explotar recién cuando alguien intenta loguearse.
    JwtModule.registerAsync({
      useFactory: () => {
        const secret = process.env.JWT_SECRET;
        if (!secret) {
          throw new Error(
            'Falta la variable de entorno JWT_SECRET (ver apps/api/.env.example).',
          );
        }
        return { secret };
      },
    }),
  ],
  controllers: [AuthController],
  providers: [AuthService, GoogleService, PasswordResetService, JwtAuthGuard, AdminGuard],
  // Los guards de @Roles se instancian en el módulo del controller que los usa,
  // y JwtAuthGuard necesita JwtService: sin este export, ese módulo no arranca.
  exports: [JwtModule],
})
export class AuthModule {}
