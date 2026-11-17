import { DomainError } from "../../shared/domain/domain-error";
import { RejectionReason, Reservation, ReservationLine } from "./reservation";
import { StockItem } from "./stock-item";

export interface AllocationResult
{
    reservation: Reservation;
    changed: StockItem[];
}

export function allocateStock(input: {
    orderId: string;
    requested: ReservationLine[];
    items: StockItem[];
    now: Date;
}): AllocationResult
{
    const { orderId, requested, items, now } = input;

    if (new Set(requested.map((l) => l.productId)).size !== requested.length)
    {
        throw new DomainError('DUPLICATE_PRODUCT', 'Each product may appear only once');
    }

    const byProduct = new Map(items.map((item) => [item.productId, item]));
    const plan: Array<{ item: StockItem; quantity: number }> = [];
    const reasons: RejectionReason[] = [];

    for (const line of requested)
    {
        const item = byProduct.get(line.productId);

        if (!item)
        {
            reasons.push({ productId: line.productId, reason: 'UNKNOWN_PRODUCT' });
        } else if (!item.canReserve(line.quantity))
        {
            reasons.push({ productId: line.productId, reason: 'INSUFFICIENT_STOCK' });
        } else {
            plan.push({ item, quantity: line.quantity });
        }
    }

    if (reasons.length > 0)
    {
        return { reservation: Reservation.rejected(orderId, requested, reasons, now), changed: [] };
    }

    for (const { item, quantity } of plan)
    {
        item.reserve(quantity);
    }

    return {
        reservation: Reservation.reserved(orderId, requested, now),
        changed: plan.map((p) => p.item)
    }
}