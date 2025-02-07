export const PRODUCT_TYPES = {
  RECURRING: 'recurring',
  ONE_OFF: 'one_off',
} as const;

export const INTERVAL_TYPES = {
  FIVE_MINUTES: '5minutes',
  DAILY: 'Daily',
  WEEKLY: 'Weekly',
  MONTHLY: 'Monthly',
  YEARLY: 'Yearly',
} as const;

export type ProductType = (typeof PRODUCT_TYPES)[keyof typeof PRODUCT_TYPES];
export type IntervalType = (typeof INTERVAL_TYPES)[keyof typeof INTERVAL_TYPES];
