import { IsNotEmpty, IsString } from 'class-validator';

// Los tres se le reenvían a Google, con estos mismos nombres.
export class GoogleDto {
  // El código de un solo uso con el que Google devuelve a la persona a la app.
  @IsString({ message: 'El código de Google debe ser texto' })
  @IsNotEmpty({ message: 'El código de Google es obligatorio' })
  code: string;

  // La clave que el navegador inventó antes de ir a Google: sin ella, un código
  // robado no sirve.
  @IsString({ message: 'El código verificador debe ser texto' })
  @IsNotEmpty({ message: 'El código verificador es obligatorio' })
  code_verifier: string;

  // La dirección de vuelta que usó el front. Google pide que sea la misma.
  @IsString({ message: 'La dirección de vuelta debe ser texto' })
  @IsNotEmpty({ message: 'La dirección de vuelta es obligatoria' })
  redirect_uri: string;
}
