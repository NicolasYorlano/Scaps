import { Module } from '@nestjs/common';
import { APP_GUARD } from '@nestjs/core';
import { minutes, ThrottlerModule } from '@nestjs/throttler';
import { AuthModule } from './auth/auth.module';
import { CartModule } from './cart/cart.module';
import { RateLimitGuard } from './common/rate-limit.guard';
import { HealthController } from './health/health.controller';
import { ProductsModule } from './products/products.module';
import { UploadsModule } from './uploads/uploads.module';

@Module({
  imports: [
    // Por cliente y por endpoint. Holgado: el listado del panel le pide 4 veces al mismo en cada carga.
    ThrottlerModule.forRoot([{ ttl: minutes(1), limit: 300 }]),
    AuthModule,
    ProductsModule,
    CartModule,
    UploadsModule,
  ],
  controllers: [HealthController],
  providers: [{ provide: APP_GUARD, useClass: RateLimitGuard }],
})
export class AppModule {}
