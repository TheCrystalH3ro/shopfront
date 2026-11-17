import { randomUUID } from "node:crypto";
import { DomainEvent } from "../../shared/domain/domain-event";
import { OutboxMessageOrmEntity } from "./outbox-message.orm.entity";

export const toOutboxRow = (event: DomainEvent): OutboxMessageOrmEntity =>
{
    const { type, occurredAt, ...payload } = event as DomainEvent & Record<string, unknown>;

    const row = new OutboxMessageOrmEntity();

    row.id = randomUUID();
    row.routingKey = type;
    row.payload = payload;
    row.occurredAt = occurredAt;
    row.publishedAt = null;

    return row;
}