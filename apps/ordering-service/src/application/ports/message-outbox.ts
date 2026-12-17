export interface OutgoingMessage
{
    type: string;
    payload: Record<string, unknown>;
    occurredAt: Date;
}

export interface MessageOutbox
{
    add(message: OutgoingMessage): Promise<void>;
}

export const MESSAGE_OUTBOX = Symbol('MESSAGE_OUTBOX');