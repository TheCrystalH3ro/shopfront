import { randomUUID } from "node:crypto";
import { AggregateRoot } from "../../shared/domain/aggregate-root";
import { DomainError } from "../../shared/domain/domain-error";
import { PaymentSucceeded } from "./events/payment-succeeded.event";
import { PaymentFailed } from "./events/payment-failed.event";

export type PaymentStatus = 'PENDING' | 'SUCCEEDED' | 'FAILED';

export interface PaymentState
{
    id: string;
    orderId: string;
    amountInCents: number;
    currency: string;
    status: PaymentStatus;
    transactionId: string | null;
    failureReason: string | null;
    version: number;
    createdAt: Date;
}

export class Payment extends AggregateRoot
{
    private constructor(private state: PaymentState)
    {
        super();
    }

    static start(input: { orderId: string, amountInCents: number; currency: string; now: Date }): Payment
    {
        if (!Number.isInteger(input.amountInCents) || input.amountInCents < 1)
        {
            throw new DomainError('PAYMENT_AMOUNT_INVALID', 'Amount must be a positive integer number of cents');
        }

        if (!/^[A-Z]{3}$/.test(input.currency))
        {
            throw new DomainError('PAYMENT_CURRENCY_INVALID', 'Currency must be a 3-letter ISO code');
        }

        return new Payment(
        {
            id: randomUUID(),
            orderId: input.orderId,
            amountInCents: input.amountInCents,
            currency: input.currency,
            status: 'PENDING',
            transactionId: null,
            failureReason: null,
            version: 1,
            createdAt: input.now
        });
    }

    static reconstitute(state: PaymentState): Payment
    {
        return new Payment(state);
    }

    get id(): string
    {
        return this.state.id;
    }

    get orderId(): string
    {
        return this.state.orderId;
    }

    get amountInCents(): number
    {
        return this.state.amountInCents;
    }

    get currency(): string
    {
        return this.state.currency;
    }

    get status(): PaymentStatus
    {
        return this.state.status;
    }

    get transactionId(): string | null
    {
        return this.state.transactionId;
    }

    get failureReason(): string | null
    {
        return this.state.failureReason;
    }

    get version(): number
    {
        return this.state.version;
    }

    get createdAt(): Date
    {
        return this.state.createdAt;
    }

    succeed(transactionId: string, now: Date): void
    {
        this.assertPending();
        this.state = { ...this.state, status: 'SUCCEEDED', transactionId };
        this.addEvent(new PaymentSucceeded(this.state.orderId, transactionId, now));
    }

    fail(reason: string, now: Date): void
    {
        this.assertPending();
        this.state = { ...this.state, status: 'FAILED', failureReason: reason };
        this.addEvent(new PaymentFailed(this.state.orderId, reason, now));
    }

    private assertPending(): void
    {
        if (this.state.status !== 'PENDING')
        {
            throw new DomainError('PAYMENT_ALREADY_DECIDED', `Payment is already ${this.state.status}`);
        }
    }
}