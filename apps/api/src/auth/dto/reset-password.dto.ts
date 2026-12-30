import { PickType } from '@nestjs/mapped-types';
import { IsNotEmpty, IsString } from 'class-validator';
import { RegisterDto } from './register.dto';

// La contraseña nueva sigue la misma regla que al registrarse.
export class ResetPasswordDto extends PickType(RegisterDto, ['password']) {
  // El código que trae el enlace del correo.
  @IsString({ message: 'El código del enlace debe ser texto' })
  @IsNotEmpty({ message: 'Falta el código del enlace' })
  token: string;
}
