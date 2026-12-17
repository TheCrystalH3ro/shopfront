import { Money } from "../../domain/order/money";
import { Order } from "../../domain/order/order";
import { OrderId } from "../../domain/order/order-id";
import { OrderLine } from "../../domain/order/order-line";
import { Quantity } from "../../domain/order/quantity";
import { OrderOrmEntity } from "./order.orm-entity";

export const toOrm = (order: Order): OrderOrmEntity =>
{
    const row = new OrderOrmEntity();

    row.id = order.id.value;
    row.customerId = order.customerId;
    row.status = order.status;
    row.currency = order.total.currency;
    row.totalInCents = order.total.amountInCents;
    row.lines = order.lines.map((l) => ({
        productId: l.productId,
        sku: l.sku,
        quantity: l.quantity.value,
        unitPriceInCents: l.unitPrice.amountInCents,
        currency: l.unitPrice.currency
    }));

    row.failureReason = order.failureReason;
    row.placedAt = order.placedAt;

    return row;
}

export const toDomain = (row: OrderOrmEntity): Order =>
    Order.reconstitute(
    {
        id: OrderId.fromString(row.id),
        customerId: row.customerId,
        status: row.status,
        failureReason: row.failureReason,
        placedAt: row.placedAt,
        lines: row.lines.map((l) => 
            OrderLine.create({
                productId: l.productId,
                sku: l.sku,
                quantity: Quantity.create(l.quantity),
                unitPrice: Money.create(l.unitPriceInCents, l.currency)
            })
        )
    });