import { AggregateRoot } from "../../shared/domain/aggregate-root";
import { StockRejected } from "./events/stock-rejected.event";
import { StockReleased } from "./events/stock-released.event";
import { StockReserved } from "./events/stock-reserved.event";

export type ReservationStatus = 'RESERVED' | 'REJECTED' | 'RELEASED';

export interface ReservationLine
{
    productId: string;
    quantity: number;
}

export interface RejectionReason
{
    productId: string;
    reason: 'UNKNOWN_PRODUCT' | 'INSUFFICIENT_STOCK'
}

export interface ReservationState
{
    orderId: string;
    status: ReservationStatus;
    lines: ReservationLine[];
    reasons: RejectionReason[];
    createdAt: Date;
}

export class Reservation extends AggregateRoot
{
    private constructor(private state: ReservationState) 
    {
        super();
    }

    static reserved(orderId: string, lines: ReservationLine[], createdAt: Date): Reservation
    {
        const reservation = new Reservation({ orderId, status: 'RESERVED', lines, reasons: [], createdAt });
        reservation.addEvent(new StockReserved(orderId, lines, createdAt));
        return reservation;
    }

    static rejected(orderId: string, lines: ReservationLine[], reasons: RejectionReason[], createdAt: Date): Reservation
    {
        const reservation = new Reservation({ orderId, status: 'REJECTED', lines, reasons, createdAt });
        reservation.addEvent(new StockRejected(orderId, reasons, createdAt));
        return reservation;
    }

    static reconstitute(state: ReservationState): Reservation
    {
        return new Reservation(state);
    }

    get orderId(): string
    {
        return this.state.orderId;
    }

    get status(): ReservationStatus
    {
        return this.state.status;
    }

    get lines(): ReservationLine[]
    {
        return this.state.lines;
    }

    get reasons(): RejectionReason[]
    {
        return this.state.reasons;
    }

    get createdAt(): Date
    {
        return this.state.createdAt;
    }

    release(now: Date): boolean
    {
        if (this.state.status !== 'RESERVED')
        {
            return false;
        }

        this.state = { ...this.state, status: 'RELEASED' };
        this.addEvent(new StockReleased(this.state.orderId, this.state.lines, now));

        return true;
    }
}