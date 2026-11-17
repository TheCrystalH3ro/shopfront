import { DomainEvent } from "../../../shared/domain/domain-event";

export class StockRejected implements DomainEvent
{
    readonly type = 'inventory.stock.rejected';

    constructor(
        public readonly orderId: string,
        public readonly reasons: ReadonlyArray<{
            productId: string;
            reason: 'UNKNOWN_PRODUCT' | 'INSUFFICIENT_STOCK';
        }>,
        public readonly occurredAt: Date
    ) {}
}