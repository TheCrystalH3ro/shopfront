import z from "zod";

export const ORDER_PLACED = 'ordering.order.placed';

export const orderPlacedPayloadSchema = z.object({
    orderId: z.uuid(),
    customerId: z.uuid(),
    lines: z
        .array(
            z.object({
                productId: z.uuid(),
                sku: z.string().min(1),
                quantity: z.number().int().min(1),
                unitPriceInCents: z.number().int().nonnegative()
            })
        )
        .min(1),
    totalInCents: z.number().int().nonnegative(),
    currency: z.string().length(3)
});

export type OrderPlacedPayload = z.infer<typeof orderPlacedPayloadSchema>;