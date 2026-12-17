import { Column, Entity, PrimaryColumn } from "typeorm";

@Entity('payments')
export class PaymentOrmEntity
{
    @PrimaryColumn({ type: 'uuid' })
    id!: string;

    @Column({ name: 'order_id', type: 'uuid' })
    orderId!: string;

    @Column({ name: 'amount_in_cents', type: 'int' })
    amountInCents!: number;

    @Column({ type: 'char', length: 3 })
    currency!: string;

    @Column({ type: 'varchar', length: 16 })
    status!: 'PENDING' | 'SUCCEEDED' | 'FAILED';

    @Column({ name: 'transaction_id', type: 'varchar', length: 100, nullable: true })
    transactionId!: string | null;

    @Column({ name: 'failure_reason', type: 'varchar', length: 200, nullable: true })
    failureReason!: string | null;

    @Column({ type: 'int' })
    version!: number;

    @Column({ name: 'created_at', type: 'timestamptz' })
    createdAt!: Date;
}