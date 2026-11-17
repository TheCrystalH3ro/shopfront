import { Injectable, Logger, OnModuleDestroy } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import { connect } from "amqplib";
import type { ConfirmChannel } from "amqplib";
import { Env } from "../../config/env.schema";
import { OutboxMessage } from "./outbox-message";

export const EVENTS_EXCHANGE = 'shop.events';

@Injectable()
export class RabbitMqPublisher implements OnModuleDestroy
{
    private readonly logger = new Logger(RabbitMqPublisher.name);
    private connection?: Awaited<ReturnType<typeof connect>>;
    private channel?: ConfirmChannel;

    constructor(private readonly config: ConfigService<Env, true>) {}

    async publish(message: OutboxMessage): Promise<void>
    {
        const channel = await this.ensureChannel();

        const envelope = {
            messageId: message.id,
            type: message.routingKey,
            occurredAt: message.occurredAt.toISOString(),
            version: 1,
            payload: message.payload
        };

        channel.publish(EVENTS_EXCHANGE, message.routingKey, Buffer.from(JSON.stringify(envelope)), 
        {
            persistent: true,
            contentType: 'application/json',
            messageId: message.id,
            type: message.routingKey,
            timestamp: message.occurredAt.getTime()
        });

        await channel.waitForConfirms();
    }

    async onModuleDestroy() : Promise<void>
    {
        await this.connection?.close().catch(() => undefined);
    }

    private async ensureChannel(): Promise<ConfirmChannel>
    {
        if (this.channel)
            return this.channel;

        const connection = await connect(this.config.get('RABBITMQ_URL', { infer: true }));
        const reset = () =>
        {
            this.channel = undefined;
            this.connection = undefined;
        };

        connection.on('error', (error: unknown) => this.logger.error(`AMQP error: ${String(error)}`));
        connection.on('close', reset);

        const channel = await connection.createConfirmChannel();
        channel.on('close', () => 
        {
            this.channel = undefined;
        });

        await channel.assertExchange(EVENTS_EXCHANGE, 'topic', { durable: true });

        this.connection = connection;
        this.channel = channel;

        return channel;
    }
}