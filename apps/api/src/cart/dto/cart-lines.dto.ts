import { PickType } from '@nestjs/mapped-types';
import { Type } from 'class-transformer';
import { ArrayMaxSize, ArrayUnique, IsArray, IsInt, IsObject, Max, Min, ValidateNested } from 'class-validator';
import { MAX_STOCK } from '../../products/dto/create-product.dto';
import { AddCartItemDto } from './add-cart-item.dto';

const MAX_LINES = 50;

export class CartLineDto extends PickType(AddCartItemDto, ['producto_id'] as const) {
  // Con tope, a diferencia de al agregar: acá no la frena el stock, y un número
  // enorme desborda el Int de la columna.
  @Max(MAX_STOCK, { message: `La cantidad no puede ser mayor que ${MAX_STOCK}` })
  @Min(1, { message: 'La cantidad debe ser 1 o mayor' })
  @IsInt({ message: 'La cantidad debe ser un número entero' })
  cantidad: number;
}

// El carrito de un visitante, tal como lo guarda su navegador.
export class CartLinesDto {
  @ArrayUnique(productKey, { message: 'Hay un producto repetido' })
  @ArrayMaxSize(MAX_LINES, { message: `El carrito no puede tener más de ${MAX_LINES} productos distintos` })
  @IsArray({ message: 'Los productos deben ser una lista' })
  @IsObject({ each: true, message: 'Cada línea debe traer producto_id y cantidad' })
  @ValidateNested({ each: true })
  @Type(() => CartLineDto)
  items: CartLineDto[];
}

// Un uuid es el mismo en mayúsculas y en minúsculas. Corre aunque la línea sea inválida.
function productKey(line?: Partial<CartLineDto>) {
  return String(line?.producto_id).toLowerCase();
}
