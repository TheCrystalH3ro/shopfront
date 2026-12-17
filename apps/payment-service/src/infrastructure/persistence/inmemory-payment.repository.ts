import { Payment } from "../../domain/payment/payment";
import { PaymentRepository } from "../../domain/payment/payment-repository";
import { DomainEvent } from "../../shared/domain/domain-event";

class InMemoryPaymentRepository implements PaymentRepository
{
    readonly store = new Map<string, Payment>();
    readonly events: DomainEvent[] = [];

    async findByOrderId(orderId: string): Promise<Payment | null> 
    {
        return this.store.get(orderId) ?? null;
    }

    async add(payment: Payment): Promise<boolean> 
    {
        if (this.store.has(payment.orderId))
            return false;

        this.store.set(payment.orderId, payment);

        return true;
    }

    async update(payment: Payment): Promise<void> 
    {
       this.events.push(...payment.pullEvents());
       this.store.set(payment.orderId, payment); 
    }
}