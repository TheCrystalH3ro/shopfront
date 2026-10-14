export const formatPrice = (cents: number, currency: string): string =>
    new Intl.NumberFormat('sk-SK', { style: 'currency', currency }).format(cents / 100);