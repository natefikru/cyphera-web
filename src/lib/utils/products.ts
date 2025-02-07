import { Product } from '@/types/api';
import { PRODUCT_TYPES } from '@/lib/constants/products';

export function formatProductInterval(product: Product): string {
  if (product.product_type !== PRODUCT_TYPES.RECURRING) {
    return 'One-time payment';
  }

  const interval = product.interval_type;
  const terms = product.term_length || 0;

  return `${interval} • ${terms} ${terms === 1 ? 'term' : 'terms'}`;
}

export function formatProductType(type: string): string {
  return type === PRODUCT_TYPES.RECURRING ? 'Recurring' : 'One-time';
}
