import z from "zod";

export const STOCK_RESERVED = 'inventory.stock.reserved';
export const STOCK_REJECTED = 'inventory.stock.rejected';

export const RELEASE_STOCK = 'inventory.command.release-stock';
export const STOCK_RELEASED = 'inventory.stock.released';

export const stockReservedPayloadSchema = z.object({
    orderId: z.uuid(),
    lines: z.array(z.object({ productId: z.uuid(), quantity: z.number().int().min(1) })).min(1)
});

export const stockRejectedPayloadSchema = z.object({
    orderId: z.uuid(),
    reasons: z
    .array(
        z.object({
            productId: z.uuid(),
            reason: z.enum(['UNKNOWN_PRODUCT', 'INSUFFICIENT_STOCK'])
        })
    )
    .min(1)
});

export const releaseStockPayloadSchema = z.object({ orderId: z.uuid() });
export const stockReleasedPayloadSchema = z.object({ orderId: z.uuid() });