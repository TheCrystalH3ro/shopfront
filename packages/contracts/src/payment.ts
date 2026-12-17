import z from "zod";

export const PROCESS_PAYMENT = 'payment.command.process';
export const PAYMENT_SUCCEEDED = 'payment.payment.succeeded';
export const PAYMENT_FAILED = 'payment.payment.failed';

export const processPaymentPayloadSchema = z.object({
    orderId: z.uuid(),
    amountInCents: z.number().int().min(1),
    currency: z.string().length(3)
});

export const paymentSucceededPayloadSchema = z.object({
    orderId: z.uuid(),
    transactionId: z.string().min(1)
});

export const paymentFailedPayloadSchema = z.object({
    orderId: z.uuid(),
    reason: z.string().min(1)
});