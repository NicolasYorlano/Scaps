import AlertIcon from '@/components/icons/AlertIcon';
import CheckIcon from '@/components/icons/CheckIcon';
import { formatFileSize, type CurrentUpload } from '@/lib/panel/uploads';

type Props = {
  id?: string;
  file: File;
  /** Dónde quedó; null si todavía no subió. */
  url: string | null;
  /** null: todavía no se intentó guardar. */
  upload: CurrentUpload | null;
  /** Lo que va adelante del nombre antes de guardar: "Nueva", en una galería que ya tiene otras. */
  label?: string;
  className?: string;
};

const iconClassName = 'mt-[0.15em] size-[1.15em] shrink-0';
const ringClassName = `${iconClassName} rounded-full border-2 border-current/30`;

/** Un archivo elegido: su nombre y su peso y, al guardar, si le falta subir, está subiendo, subió o falló. */
export default function UploadLine({ id, file, url, upload, label, className = '' }: Props) {
  const mine = upload?.file === file;

  let icon = null;
  let text = `${label ? `${label}: ` : ''}${file.name}, ${formatFileSize(file.size)}`;
  let color = 'text-scaps-text-muted';
  if (url !== null) {
    icon = <CheckIcon className={`${iconClassName} text-scaps-edit`} />;
    text = `Subió ${file.name}`;
    color = 'text-scaps-text-secondary';
  } else if (mine && upload.failed) {
    icon = <AlertIcon className={`${iconClassName} text-scaps-warning`} />;
    text = `No se pudo subir ${file.name}`;
    color = 'text-scaps-text';
  } else if (mine) {
    icon = <span aria-hidden="true" className={`${ringClassName} animate-spin border-t-current motion-reduce:animate-none`} />;
    text = `Subiendo ${file.name}…`;
    color = 'text-scaps-text';
  } else if (upload) {
    icon = <span aria-hidden="true" className={ringClassName} />;
    text = `Falta subir ${file.name}`;
  }

  return (
    <p id={id} className={`flex gap-1.5 ${color} ${className}`}>
      {icon}
      <span className="min-w-0 wrap-break-word">{text}</span>
    </p>
  );
}
