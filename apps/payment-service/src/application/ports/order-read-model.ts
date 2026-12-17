export interface OrderView
{
    id: string;
    customerId: string;
    status: 'PENDING' | 'CONFIRMED' | 'REJECTED' | 'CANCELLED';
    totalInCents: number;
    currency: string;
    placedAt: string;
    lines: Array<{ productId: string; sku: string; quantity: number; unitPriceInCents: number}>;
}

export interface OrderReadModel
{
    findById(id: string): Promise<OrderView | null>;
}

export const ORDER_READ_MODEL = Symbol("ORDER_READ_MODEL");