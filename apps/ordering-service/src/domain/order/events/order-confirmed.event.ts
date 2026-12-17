import { DomainEvent } from "../../../shared/domain/domain-event";

export class OrderConfirmed implements DomainEvent
{
    readonly type = 'ordering.order.confirmed';
    constructor(
        public readonly orderId: string,
        public readonly occurredAt: Date
    ) {}
}