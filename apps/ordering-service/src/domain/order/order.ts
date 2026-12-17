import { AggregateRoot } from "../../shared/domain/aggregate-root";
import { DomainError } from "../../shared/domain/domain-error";
import { OrderCancelled } from "./events/order-cancelled.event";
import { OrderConfirmed } from "./events/order-confirmed.event";
import { OrderPlaced } from "./events/order-placed.event";
import { OrderRejected } from "./events/order-rejected.event";
import { Money } from "./money";
import { OrderId } from "./order-id";
import { OrderLine } from "./order-line";

export type OrderStatus = 
    | 'PENDING' 
    | 'AWAITING_PAYMENT'
    | 'CONFIRMED' 
    | 'REJECTED' 
    | 'CANCELLING'
    | 'CANCELLED';

export interface OrderState
{
    id: OrderId;
    customerId: string;
    lines: OrderLine[];
    status: OrderStatus;
    failureReason: string | null;
    placedAt: Date;
}

const MAX_REASON_LENGTH = 200;

export class Order extends AggregateRoot
{
    static readonly MAX_LINES = 50;

    private constructor(private state: OrderState)
    {
        super();
    }

    static place(input: { id: OrderId; customerId: string; lines: OrderLine[]; placedAt: Date }) : Order
    {
        const { lines } = input;

        if (lines.length === 0)
        {
            throw new DomainError('ORDER_EMPTY', 'Order must contain at least one line');
        }

        if (lines.length > Order.MAX_LINES)
        {
            throw new DomainError('ORDER_TOO_LARGE', `Order may have at most ${Order.MAX_LINES} lines`);
        }

        if (new Set(lines.map((l) => l.productId)).size !== lines.length)
        {
            throw new DomainError('ORDER_DUPLICATE_PRODUCT', 'Each product may appear only once');
        }

        if (new Set(lines.map((l) => l.unitPrice.currency)).size !== 1)
        {
            throw new DomainError('ORDER_MIXED_CURRENCY', 'All lines must use the same currency');
        }

        const order = new Order(
        {
            id: input.id,
            customerId: input.customerId,
            lines: [...lines],
            status: 'PENDING',
            failureReason: null,
            placedAt: input.placedAt
        });

        order.addEvent(
            new OrderPlaced(
                input.id.value,
                input.customerId,
                lines.map((l) => ({
                    productId: l.productId,
                    sku: l.sku,
                    quantity: l.quantity.value,
                    unitPriceInCents: l.unitPrice.amountInCents
                })),
                order.total.amountInCents,
                order.total.currency,
                input.placedAt
            )
        );

        return order;
    }

    static reconstitute(state: OrderState): Order
    {
        return new Order(state);
    }

    get id(): OrderId
    {
        return this.state.id;
    }

    get customerId(): string
    {
        return this.state.customerId;
    }

    get lines(): readonly OrderLine[]
    {
        return this.state.lines;
    }

    get status(): OrderStatus
    {
        return this.state.status;
    }

    get failureReason(): string | null
    {
        return this.state.failureReason;
    }

    get placedAt(): Date
    {
        return this.state.placedAt;
    }

    get total(): Money
    {
        return this.state.lines.map((l) => l.total()).reduce((sum, next) => sum.add(next));
    }

    markStockReserved(): boolean
    {
        return this.transition('PENDING', 'AWAITING_PAYMENT');
    }

    markStockRejected(reason: string, now: Date): boolean
    {
        const failureReason = reason.slice(0, MAX_REASON_LENGTH);
        const changed = this.transition('PENDING', 'REJECTED', { failureReason });

        if (changed)
            this.addEvent(new OrderRejected(this.id.value, failureReason, now));

        return changed;
    }

    confirm(now: Date): boolean
    {
        const changed = this.transition('AWAITING_PAYMENT', 'CONFIRMED');

        if (changed)
            this.addEvent(new OrderConfirmed(this.id.value, now));

        return changed;
    }

    startCancellation(reason: string): boolean
    {
        return this.transition('AWAITING_PAYMENT', 'CANCELLING', {
            failureReason: reason.slice(0, MAX_REASON_LENGTH),
        });
    }

    completeCancellation(now: Date): boolean
    {
        const changed = this.transition('CANCELLING', 'CANCELLED');

        if (changed)
            this.addEvent(new OrderCancelled(this.id.value, this.state.failureReason ?? 'UNKNOWN', now));

        return changed;
    }

    private transition(from: OrderStatus, to: OrderStatus, patch: Partial<OrderState> = {}): boolean
    {
        if (this.state.status === to)
        {
            return false;
        }

        if (this.state.status !== from)
        {
            throw new DomainError(
                'ORDER_INVALID_TRANSITION',
                `Order ${this.state.id.value} cannot move from ${this.state.status} to ${to}`
            );
        }

        this.state = { ...this.state, ...patch, status: to };

        return true;
    }
}