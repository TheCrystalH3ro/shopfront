export interface OutboxMessage
{
    id: string;
    routingKey: string;
    payload: Record<string, unknown>;
    occurredAt: Date;
}