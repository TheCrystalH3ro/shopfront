import { DomainEvent } from "../../../shared/domain/domain-event";

export class StockReserved implements DomainEvent
{
    readonly type = 'inventory.stock.reserved';

    constructor(
        public readonly orderId: string,
        public readonly lines: ReadonlyArray<{ productId: string; quantity: number }>,
        public readonly occurredAt: Date
    ) {}
}