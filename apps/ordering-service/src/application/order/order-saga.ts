import { Inject, Injectable } from "@nestjs/common";
import { ORDER_REPOSITORY } from "../../domain/order/order-repository";
import type { OrderRepository } from "../../domain/order/order-repository";
import { MESSAGE_OUTBOX } from "../ports/message-outbox";
import type { MessageOutbox } from "../ports/message-outbox";
import { CLOCK } from "../ports/clock";
import type { Clock } from "../ports/clock";
import { Order } from "../../domain/order/order";
import { PROCESS_PAYMENT, RELEASE_STOCK } from "@shopfront/contracts";
import { OrderId } from "../../domain/order/order-id";
import { NotFoundError } from "../../shared/domain/not-found-error";

export interface StockRejection
{
    productId: string;
    reason: string;
}

@Injectable()
export class OrderSaga
{
    constructor(
        @Inject(ORDER_REPOSITORY) private readonly orders: OrderRepository,
        @Inject(MESSAGE_OUTBOX) private readonly outbox: MessageOutbox,
        @Inject(CLOCK) private readonly clock: Clock
    ) {}

    async onStockReserved(orderId: string): Promise<void>
    {
        const order = await this.load(orderId);
        
        if (!order.markStockReserved())
            return;

        await this.orders.save(order);
        await this.outbox.add({
            type: PROCESS_PAYMENT,
            occurredAt: this.clock.now(),
            payload: {
                orderId,
                amountInCents: order.total.amountInCents,
                currency: order.total.currency
            }
        });
    }

    async onStockRejected(orderId: string, rejections: StockRejection[]): Promise<void>
    {
        const order = await this.load(orderId);
        const reason = rejections.map((r) => `${r.reason}:${r.productId}`).join(',');

        if (!order.markStockRejected(reason, this.clock.now()))
            return;

        await this.orders.save(order);
    }

    async onPaymentSucceeded(orderId: string): Promise<void>
    {
        const order = await this.load(orderId);

        if (!order.confirm(this.clock.now()))
            return;

        await this.orders.save(order);
    }

    async onPaymentFailed(orderId: string, reason: string): Promise<void>
    {
        const order = await this.load(orderId);

        if (!order.startCancellation(`PAYMENT_FAILED: ${reason}`))
            return;

        await this.orders.save(order);
        await this.outbox.add({ type: RELEASE_STOCK, occurredAt: this.clock.now(), payload: { orderId } });
    }

    async onStockReleased(orderId: string): Promise<void>
    {
        const order = await this.load(orderId);

        if (!order.completeCancellation(this.clock.now()))
            return;

        await this.orders.save(order);
    }

    private async load(orderId: string) : Promise<Order>
    {
        const order = await this.orders.findForUpdate(OrderId.fromString(orderId));

        if (!order)
        {
            throw new NotFoundError('ORDER_NOT_FOUND', `Order ${orderId} does not exist`);
        }

        return order;
    }
}