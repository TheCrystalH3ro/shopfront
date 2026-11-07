import { DomainEvent } from "../../../shared/domain/domain-event";

export interface OrderPlacedLine
{
    readonly productId: string;
    readonly sku: string;
    readonly quantity: number;
    readonly unitPriceInCents: number;
}

export class OrderPlaced implements DomainEvent
{
    readonly type = 'ordering.order.placed';

    constructor(
        public readonly orderId: string,
        public readonly customerId: string,
        public readonly lines: ReadonlyArray<OrderPlacedLine>,
        public readonly totalInCents: number,
        public readonly currency: string,
        public readonly occurredAt: Date
    ) {}
}