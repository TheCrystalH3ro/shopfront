import { DomainEvent } from "../../../shared/domain/domain-event";

export class PaymentSucceeded implements DomainEvent
{
    readonly type = 'payment.payment.succeeded';
    constructor(
        public readonly orderId: string,
        public readonly transactionId: string,
        public readonly occurredAt: Date
    ) {}
}