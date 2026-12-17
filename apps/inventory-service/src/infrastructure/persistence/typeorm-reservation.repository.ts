import { Injectable } from "@nestjs/common";
import { Reservation } from "../../domain/stock/reservation";
import { ReservationRepository } from "../../domain/stock/reservation-repository";
import { TypeOrmUnitOfWork } from "../database/typeorm-unit-of-work";
import { OutboxMessageOrmEntity } from "./outbox-message.orm.entity";
import { toOutboxRow } from "./outbox-row";
import { ReservationOrmEntity } from "./reservation.orm.entity";

@Injectable()
export class TypeOrmReservationRepository implements ReservationRepository
{
    constructor(private readonly uow: TypeOrmUnitOfWork) {}

    async findByOrderId(orderId: string): Promise<Reservation | null> 
    {
        const row = await this.uow.manager.findOneBy(ReservationOrmEntity, { orderId });
        return row ? Reservation.reconstitute(
        { 
            orderId: row.orderId,
            status: row.status,
            lines: row.lines,
            reasons: row.reasons,
            createdAt: row.createdAt
        }) : null;    
    }

    async add(reservation: Reservation): Promise<void> 
    {
        const events = reservation.pullEvents();
        const manager = this.uow.manager;

        await manager.insert(ReservationOrmEntity, 
        {
            orderId: reservation.orderId,
            status: reservation.status,
            lines: [...reservation.lines],
            reasons: [...reservation.reasons],
            createdAt: reservation.createdAt
        });

        if (events.length > 0)
        {
            await manager.save(OutboxMessageOrmEntity, events.map(toOutboxRow));
        }
    }

    async update(reservation: Reservation): Promise<void>
    {
        const events = reservation.pullEvents();
        const manager = this.uow.manager;

        await manager.update(
            ReservationOrmEntity,
            { orderId: reservation.orderId },
            { status: reservation.status }
        );

        if (events.length > 0)
        {
            await manager.save(OutboxMessageOrmEntity, events.map(toOutboxRow));
        }
    }
}