export const PRODUCT_TYPES = {
  ONE_OFF: 'one_off',
  RECURRING: 'recurring',
} as const;

export const INTERVAL_TYPES = {
  ONE_MINUTE: '1min',
  FIVE_MINUTES: '5mins',
  DAILY: 'daily',
  WEEKLY: 'week',
  MONTHLY: 'month',
  YEARLY: 'year',
} as const;

export type ProductType = (typeof PRODUCT_TYPES)[keyof typeof PRODUCT_TYPES];
export type IntervalType = (typeof INTERVAL_TYPES)[keyof typeof INTERVAL_TYPES];
