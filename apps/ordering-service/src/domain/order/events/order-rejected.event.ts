import { DomainEvent } from "../../../shared/domain/domain-event";

export class OrderRejected implements DomainEvent
{
    readonly type = 'ordering.order.rejected';
    constructor(
        public readonly orderId: string,
        public readonly reason: string,
        public readonly occurredAt: Date
    ) {}
}