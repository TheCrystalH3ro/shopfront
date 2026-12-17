export interface OrderView
{
    id: string;
    customerId: string;
    status: 'PENDING' | 'AWAITING_PAYMENT' | 'CONFIRMED' | 'REJECTED' | 'CANCELLING' | 'CANCELLED';
    totalInCents: number;
    currency: string;
    failureReason: string | null;
    placedAt: string;
    lines: Array<{ productId: string; sku: string; quantity: number; unitPriceInCents: number}>;
}

export interface OrderReadModel
{
    findById(id: string): Promise<OrderView | null>;
}

export const ORDER_READ_MODEL = Symbol("ORDER_READ_MODEL");