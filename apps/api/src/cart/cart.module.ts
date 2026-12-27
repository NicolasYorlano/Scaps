import { Module } from '@nestjs/common';
import { AuthModule } from '../auth/auth.module';
import { PrismaModule } from '../prisma/prisma.module';
import { CartQuoteController } from './cart-quote.controller';
import { CartController } from './cart.controller';
import { CartService } from './cart.service';

@Module({
  // AuthModule aporta el JwtService que necesita JwtAuthGuard.
  imports: [PrismaModule, AuthModule],
  controllers: [CartController, CartQuoteController],
  providers: [CartService],
})
export class CartModule {}
