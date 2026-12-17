import { DomainEvent } from "../../../shared/domain/domain-event";

export class StockReleased implements DomainEvent
{
    readonly type = 'inventory.stock.released';

    constructor(
        public readonly orderId: string,
        public readonly lines: ReadonlyArray<{ productId: string; quantity: number }>,
        public readonly occurredAt: Date
    ) {}
}