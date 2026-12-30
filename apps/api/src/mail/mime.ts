import { randomUUID } from 'node:crypto';

export interface Mail {
  to: string;
  subject: string;
  text: string;
  html: string;
}

/** El correo en el formato que viaja por internet (MIME), con sus dos versiones: texto simple y HTML. */
export function buildMime({ to, subject, text, html }: Mail): string {
  const boundary = randomUUID();
  const part = (type: string, body: string) => [
    `--${boundary}`,
    `Content-Type: ${type}; charset=utf-8`,
    'Content-Transfer-Encoding: base64',
    '',
    toBase64(body).replace(/.{76}/g, '$&\r\n'), // el largo máximo de un renglón
  ];

  return [
    `To: ${to}`,
    `Subject: ${encodeHeader(subject)}`,
    'MIME-Version: 1.0',
    'Content-Type: multipart/alternative;',
    ` boundary="${boundary}"`, // el espacio de adelante: sigue el renglón anterior
    '',
    ...part('text/plain', text),
    ...part('text/html', html),
    `--${boundary}--`,
  ].join('\r\n');
}

// Una cabecera no admite tildes ni eñes: va codificada, en tramos de hasta 75 caracteres.
function encodeHeader(text: string): string {
  const chunks = text.match(/.{1,11}/gu) ?? [];
  return chunks.map((chunk) => `=?UTF-8?B?${toBase64(chunk)}?=`).join('\r\n ');
}

function toBase64(text: string): string {
  return Buffer.from(text).toString('base64');
}
