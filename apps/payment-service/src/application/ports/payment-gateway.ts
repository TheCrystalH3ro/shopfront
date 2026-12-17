export interface ChargeRequest
{
    idempotencyKey: string;
    amountInCents: number;
    currency: string;
}

export type ChargeResult =
    | { approved: true; transactionId: string; }
    | { approved: false; reason: string; }

export interface PaymentGateway
{
    charge(request: ChargeRequest): Promise<ChargeResult>;
}

export const PAYMENT_GATEWAY = Symbol('PAYMENT_GATEWAY');