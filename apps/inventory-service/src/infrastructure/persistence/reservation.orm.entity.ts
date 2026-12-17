import { Column, Entity, PrimaryColumn } from "typeorm";
import { RejectionReason, ReservationLine } from "../../domain/stock/reservation";

@Entity('reservations')
export class ReservationOrmEntity
{
    @PrimaryColumn({ name: 'order_id', type: 'uuid' })
    orderId!: string;

    @Column({ type: 'varchar', length: 16 })
    status!: 'RESERVED' | 'REJECTED' | 'RELEASED';

    @Column({ type: 'jsonb' })
    lines!: ReservationLine[];

    @Column({ type: 'jsonb' })
    reasons!: RejectionReason[];

    @Column({ name: 'created_at', type: 'timestamptz' })
    createdAt!: Date;
}