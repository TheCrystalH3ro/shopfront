import { Column, Entity, PrimaryColumn } from "typeorm";

@Entity('outbox_messages')
export class OutboxMessageOrmEntity
{
    @PrimaryColumn({ type: 'uuid' })
    id!: string;

    @Column({ name: 'routing_key', type: 'varchar', length: 200 })
    routingKey!: string;

    @Column({ type: 'jsonb' })
    payload!: Record<string, unknown>;

    @Column({ name: 'occurred_at', type: 'timestamptz' })
    occurredAt!: Date;

    @Column({ name: 'published_at', type: 'timestamptz', nullable: true })
    publishedAt!: Date | null;
}