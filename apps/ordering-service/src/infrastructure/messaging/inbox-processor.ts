import { Injectable, Logger } from "@nestjs/common";
import { TypeOrmUnitOfWork } from "../database/typeorm-unit-of-work";

export type InboxResult = 'processed' | 'duplicate';

@Injectable()
export class InboxProcessor
{
    private readonly logger = new Logger(InboxProcessor.name);

    constructor(private readonly uow: TypeOrmUnitOfWork) {}

    async process(
        consumer: string,
        messageId: string,
        work: () => Promise<void>
    ) : Promise<InboxResult>
    {
        return this.uow.run(async () => {
            const inserted = (await this.uow.manager.query(
                `INSERT INTO inbox_messages (consumer, message_id, received_at)
                VALUES ($1, $2, now())
                ON CONFLICT DO NOTHING
                RETURNING message_id`,
                [consumer, messageId]
            )) as unknown[];

            if (inserted.length === 0)
            {
                this.logger.warn(`Duplicate message ${messageId} for consumer ${consumer}, skipping`);
                return 'duplicate';
            }

            await work();
            return 'processed';
        });
    }
}