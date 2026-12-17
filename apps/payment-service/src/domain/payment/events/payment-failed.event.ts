import { DomainEvent } from "../../../shared/domain/domain-event";

export class PaymentFailed implements DomainEvent
{
    readonly type = 'payment.payment.failed';
    constructor(
       public readonly orderId: string,
       public readonly reason: string,
       public readonly occurredAt: Date 
    ) {}
}