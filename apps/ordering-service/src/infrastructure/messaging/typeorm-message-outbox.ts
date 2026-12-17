import { Injectable } from "@nestjs/common";
import { MessageOutbox, OutgoingMessage } from "../../application/ports/message-outbox";
import { TypeOrmUnitOfWork } from "../database/typeorm-unit-of-work";
import { OutboxMessageOrmEntity } from "../persistence/outbox-message.orm.entity";
import { randomUUID } from "node:crypto";

@Injectable()
export class TypeOrmMessageOutbox implements MessageOutbox
{
    constructor(private readonly uow: TypeOrmUnitOfWork) {}

    async add(message: OutgoingMessage): Promise<void> 
    {
        const row = new OutboxMessageOrmEntity();
        row.id = randomUUID();
        row.routingKey = message.type;
        row.payload = message.payload;
        row.occurredAt = message.occurredAt;
        row.publishedAt = null;
        await this.uow.manager.save(OutboxMessageOrmEntity, row);
    }
}