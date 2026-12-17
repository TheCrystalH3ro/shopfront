import { Column, Entity, PrimaryColumn } from "typeorm";

export interface OrderLineRow
{
    productId: string;
    sku: string;
    quantity: number;
    unitPriceInCents: number;
    currency: string;
}

@Entity('orders')
export class OrderOrmEntity
{
    @PrimaryColumn({ type: 'uuid' })
    id!: string;

    @Column({ name: 'customer_id',  type: 'uuid' })
    customerId!: string;

    @Column({ type: 'varchar', length: 16 })
    status!: 'PENDING' | 'AWAITING_PAYMENT' | 'CONFIRMED' | 'REJECTED' | 'CANCELLING' | 'CANCELLED';

    @Column({ type: 'char', length: 3 })
    currency!: string;

    @Column({ name: 'total_in_cents', type: 'int' })
    totalInCents!: number;

    @Column({ type: 'jsonb' })
    lines!: OrderLineRow[];

    @Column({ name: 'failure_reason', type: 'varchar', length: 200, nullable: true })
    failureReason!: string | null;

    @Column({ name: 'placed_at', type: 'timestamptz' })
    placedAt!: Date;
}