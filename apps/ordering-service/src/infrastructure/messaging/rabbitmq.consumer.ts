import { Logger } from "@nestjs/common";
import { ConfirmChannel, connect, ConsumeMessage } from "amqplib";
import { messageEnvelopeSchema } from '@shopfront/contracts';
import { DomainError } from "../../shared/domain/domain-error";

export class PoisonMessageError extends Error {}

export interface IncomingMessage
{
    messageId: string;
    type: string;
    payload: unknown;
    attempt: number;
}

export interface ConsumerOptions
{
    url: string;
    queue: string;
    bindings: string[];
    maxAttempts: number;
    retryDelayMs: number;
    handler: (message: IncomingMessage) => Promise<void>;
}

const EVENTS_EXCHANGE = 'shop.events';
const DLX = 'shop.dlx';
const RECONNECT_DELAY_MS = 3000;
const sleep = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

export class RabbitMqConsumer
{
    private readonly logger = new Logger(RabbitMqConsumer.name);
    private connection?: Awaited<ReturnType<typeof connect>>;
    private stopped = false;
    private connecting = false;

    constructor(private readonly options: ConsumerOptions) {}

    start(): void
    {
        this.stopped = false;
        void this.connectWithRetry();
    }

    async stop(): Promise<void>
    {
        this.stopped = true;
        await this.connection?.close().catch(() => undefined);
    }

    private async connectWithRetry(): Promise<void>
    {
        if (this.connecting)
            return;

        this.connecting = true;

        try {
            while (!this.stopped)
            {
                try {
                    await this.connectOnce();
                    return;
                } catch (error)
                {
                    this.logger.warn(`Cannot start consumer, retrying: ${String(error)}`);
                    await sleep(RECONNECT_DELAY_MS);
                }
            }
        } finally {
            this.connecting = false;
        }
    }

    private async connectOnce(): Promise<void>
    {
        const connection = await connect(this.options.url);
        connection.on('error', (error: unknown) => this.logger.error(`AMQP error: ${String(error)}`));
        connection.on('close', () => {
            this.connection = undefined;
            if (!this.stopped)
                void this.connectWithRetry();
        });

        try {
            const channel = await connection.createConfirmChannel();
            await this.assertTopology(channel);
            await channel.prefetch(1);
            await channel.consume(this.options.queue, (msg) => void this.onMessage(channel, msg));
        } catch (error)
        {
            await connection.close().catch(() => undefined);
            throw error;
        }

        this.connection = connection;
        this.logger.log(`Consuming ${this.options.queue}`);
    }

    private async assertTopology(channel: ConfirmChannel): Promise<void>
    {
        const { queue, bindings, retryDelayMs } = this.options;

        await channel.assertExchange(EVENTS_EXCHANGE, 'topic', { durable: true });
        await channel.assertExchange(DLX, 'direct', { durable: true });

        await channel.assertQueue(queue, {
            durable: true,
            deadLetterExchange: DLX,
            deadLetterRoutingKey: queue
        });

        for (const key of bindings)
        {
            await channel.bindQueue(queue, EVENTS_EXCHANGE, key);
        }

        await channel.assertQueue(`${queue}.dlq`, { durable: true });
        await channel.bindQueue(`${queue}.dlq`, DLX, queue);

        await channel.assertQueue(`${queue}.retry`, {
            durable: true,
            messageTtl: retryDelayMs,
            deadLetterExchange: '',
            deadLetterRoutingKey: queue
        });
    }

    private async onMessage(channel: ConfirmChannel, msg: ConsumeMessage | null): Promise<void>
    {
        if (!msg)
            return;

        const attempt = Number(msg.properties.headers?.['x-attempt'] ?? 1);

        try {
            await this.options.handler(this.parse(msg, attempt));
        } catch (error)
        {
            await this.handleFailure(channel, msg, attempt, error);
            return;
        }

        this.safely(() => channel.ack(msg));
    }

    private parse(msg: ConsumeMessage, attempt: number): IncomingMessage
    {
        let json: unknown;

        try {
            json = JSON.parse(msg.content.toString('utf8'));
        } catch {
            throw new PoisonMessageError('Body is not valid JSON');
        }

        const envelope = messageEnvelopeSchema.safeParse(json);

        if (!envelope.success)
        {
            throw new PoisonMessageError(`Invalid envelope: ${envelope.error.message}`);
        }

        return {
            messageId: envelope.data.messageId,
            type: envelope.data.type,
            payload: envelope.data.payload,
            attempt
        };
    }

    private async handleFailure(channel: ConfirmChannel, msg: ConsumeMessage, attempt: number, error: unknown): Promise<void>
    {
        const { queue, maxAttempts, retryDelayMs } = this.options;
        const id = msg.properties.messageId ?? 'unknown';

        if (error instanceof PoisonMessageError || error instanceof DomainError)
        {
            this.logger.error(`Message ${id} is permanently invalid, to DLQ: ${String(error)}`);
            this.safely(() => channel.nack(msg, false, false));
            return;
        }

        if (attempt >= maxAttempts)
        {
            this.logger.error(`Message ${id} failed ${attempt} times, to DLQ: ${String(error)}`);
            this.safely(() => channel.nack(msg, false, false));
            return;
        }

        this.logger.warn(
            `Message ${id} failed (attempt ${attempt}/${maxAttempts}), retry in ${retryDelayMs} ms: ${String(error)}`
        );

        try {
            channel.sendToQueue(`${queue}.retry`, msg.content, {
                persistent: true,
                contentType: msg.properties.contentType,
                messageId: msg.properties.messageId,
                type: msg.properties.type,
                timestamp: msg.properties.timestamp,
                headers: { 'x-attempt': attempt + 1 }
            });

            await channel.waitForConfirms();
            this.safely(() => channel.ack(msg));
        } catch (retryError) {
            this.logger.error(`Retry publish failed, requeueing: ${String(retryError)}`);
            this.safely(() => channel.nack(msg, false, true));
        }
    }

    private safely(action: () => void): void
    {
        try {
            action();
        } catch (error)
        {
            this.logger.warn(`Channel operation failed (channel closed?): ${String(error)}`);
        }
    }
}