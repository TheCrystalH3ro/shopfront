import { Payment } from "./payment";

export interface PaymentRepository
{
    findByOrderId(orderId: string): Promise<Payment | null>;

    add(payment: Payment): Promise<boolean>;

    update(payment: Payment): Promise<void>;
}

export const PAYMENT_REPOSITORY = Symbol('PAYMENT_REPOSITORY');