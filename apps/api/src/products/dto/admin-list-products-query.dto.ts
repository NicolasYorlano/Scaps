import { IsBoolean, IsInt, IsOptional, Max, Min } from 'class-validator';
import { QueryBoolean } from '../../common/query-boolean';
import { QueryInt } from '../../common/query-int';
import { MAX_STOCK } from './create-product.dto';
import { ListProductsQueryDto } from './list-products-query.dto';

export class AdminListProductsQueryDto extends ListProductsQueryDto {
  // Omitido trae todos, activos e inactivos.
  @IsOptional()
  @QueryBoolean()
  @IsBoolean({ message: 'El filtro de activo debe ser true o false' })
  activo?: boolean;

  // Los que tienen ese stock o menos: con 0, solo los agotados.
  @IsOptional()
  @QueryInt()
  @IsInt({ message: 'El stock máximo debe ser un número entero' })
  @Min(0, { message: 'El stock máximo no puede ser negativo' })
  @Max(MAX_STOCK, { message: `El stock máximo no puede ser mayor que ${MAX_STOCK}` })
  stock_max?: number;
}
