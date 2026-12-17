import { DomainEvent } from "../../../shared/domain/domain-event";

export class OrderCancelled implements DomainEvent
{
    readonly type = 'ordering.order.cancelled';
    constructor(
        public readonly orderId: string,
        public readonly reason: string,
        public readonly occurredAt: Date
    ) {}
}