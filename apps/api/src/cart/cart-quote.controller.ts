import { Body, Controller, HttpCode, HttpStatus, Post } from '@nestjs/common';
import type { CartQuoteResponse } from './cart-response';
import { CartService } from './cart.service';
import { CartLinesDto } from './dto/cart-lines.dto';

// La única ruta pública del carrito. Va aparte para que el guard de
// CartController siga cubriendo todas las demás.
@Controller('cart')
export class CartQuoteController {
  constructor(private readonly cart: CartService) {}

  // POST por el body, pero no guarda nada: 200 y no 201.
  @Post('quote')
  @HttpCode(HttpStatus.OK)
  quote(@Body() dto: CartLinesDto): Promise<CartQuoteResponse> {
    return this.cart.quote(dto);
  }
}
