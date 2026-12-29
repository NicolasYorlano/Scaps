import { noticeBoxClassName } from '@/components/ui/text-styles';
import { useCartStore } from '@/stores/cart-store';

/** Al ingresar, la cuenta ya tenía productos: sin este aviso, el total sube sin explicación. Se va con el primer cambio. */
export default function SavedItemsNotice({ className = '' }: { className?: string }) {
  const accountHadMore = useCartStore((s) => s.accountHadMore);
  if (!accountHadMore) return null;

  return (
    <p className={`${noticeBoxClassName} ${className}`}>Sumamos lo que ya tenías guardado en tu cuenta.</p>
  );
}
