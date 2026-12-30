import type { Mail } from '../mail/mime';

const TITLE = 'Elegí una contraseña nueva';
const REASON = 'Recibimos un pedido para elegir una contraseña nueva en tu cuenta de Scaps.';
const NOTE = 'El enlace vale por 30 minutos y se usa una sola vez. Si no lo pediste vos, no hagas nada: tu cuenta sigue igual.';

/** El correo con el enlace. No nombra a la persona: el registro no comprueba de quién es el email, y ese nombre lo pudo escribir otro. */
export function passwordResetEmail(link: string): Omit<Mail, 'to'> {
  return {
    subject: 'Elegí una contraseña nueva para Scaps',
    text: `${REASON}\n\nAbrí este enlace para elegirla:\n${link}\n\n${NOTE}`,
    html: buildHtml(link),
  };
}

// Tablas y estilos en cada etiqueta: muchos programas de correo ignoran el CSS moderno. Sin imágenes, que suelen venir bloqueadas.
// El botón lleva un borde de su mismo color: el modo oscuro de Gmail lo aclara, y sin él se pierde en el fondo.
function buildHtml(link: string): string {
  return `<!doctype html>
<html lang="es">
<head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"></head>
<body style="margin:0;background:#f4f4f4">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f4f4f4"><tr><td align="center" style="padding:32px 16px">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:480px;background:#ffffff;border:1px solid #e0e0e0;border-radius:4px"><tr><td style="padding:32px 28px;font-family:Helvetica,Arial,sans-serif;font-size:16px;line-height:1.5;color:#3d3d3d">
<p style="margin:0 0 24px;font-family:Didot,Georgia,serif;font-size:26px;line-height:1;color:#121212">Scaps</p>
<h1 style="margin:0 0 12px;font-size:22px;line-height:1.25;color:#121212">${TITLE}</h1>
<p style="margin:0 0 24px">${REASON}</p>
<p style="margin:0 0 24px"><a href="${link}" style="display:inline-block;padding:12px 26px;border:2px solid #121212;border-radius:4px;background:#121212;color:#ffffff;font-weight:bold;text-decoration:none">Elegir contraseña</a></p>
<p style="margin:0 0 24px">${NOTE}</p>
<p style="margin:0;font-size:13px;color:#6b6b6b">¿El botón no anda? Copiá esta dirección en el navegador:<br><a href="${link}" style="color:#6b6b6b;word-break:break-all">${link}</a></p>
</td></tr></table>
</td></tr></table>
</body>
</html>`;
}
