import { Injectable, Logger } from "@nestjs/common";
import { DataSource } from "typeorm";
import { OutboxMessage } from "./outbox-message";

interface PendingRow
{
    id: string;
    routing_key: string;
    payload: Record<string, unknown>;
    occurred_at: Date;
}

@Injectable()
export class TypeOrmOutboxStore
{
    private readonly logger = new Logger(TypeOrmOutboxStore.name);

    constructor(private readonly dataSource: DataSource) {}

    async dispatchPending(
        limit: number,
        deliver: (message: OutboxMessage) => Promise<void>,
    ) : Promise<number>
    {
        return this.dataSource.transaction(async (manager) => 
        {
            const rows = (await manager.query(
                `SELECT id, routing_key, payload, occurred_at
                FROM outbox_messages
                WHERE published_at IS NULL
                ORDER BY seq
                LIMIT $1
                    FOR UPDATE SKIP LOCKED`,
            [limit]
            )) as PendingRow[];

            let delivered = 0;

            for (const row of rows)
            {
                try {
                    await deliver({
                        id: row.id,
                        routingKey: row.routing_key,
                        payload: row.payload,
                        occurredAt: row.occurred_at
                    });
                } catch (error)
                {
                    this.logger.warn(`Delivery of ${row.id} failed: ${String(error)}`);
                    break;
                }

                await manager.query(`UPDATE outbox_messages SET published_at = now() WHERE id = $1`, [
                    row.id
                ]);

                delivered++;
            }

            return delivered;
        });
    }
}