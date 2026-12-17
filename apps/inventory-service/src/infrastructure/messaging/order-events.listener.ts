import { Injectable, OnApplicationBootstrap, OnApplicationShutdown } from "@nestjs/common";
import { IncomingMessage, PoisonMessageError, RabbitMqConsumer } from "./rabbitmq.consumer";
import { ConfigService } from "@nestjs/config";
import { Env } from "../../config/env.schema";
import { InboxProcessor } from "./inbox-processor";
import { CommandBus } from "@nestjs/cqrs";
import { ORDER_PLACED, orderPlacedPayloadSchema, RELEASE_STOCK, releaseStockPayloadSchema } from "@shopfront/contracts";
import { ReserveStockCommand } from "../../application/stock/reserve-stock.command";
import z from "zod";
import { ReleaseStockCommand } from "../../application/stock/release-stock.command";

const QUEUE = 'inventory.order-events';

@Injectable()
export class OrderEventsListener implements OnApplicationBootstrap, OnApplicationShutdown
{
    private consumer?: RabbitMqConsumer;

    constructor(
        private readonly config: ConfigService<Env, true>,
        private readonly inbox: InboxProcessor,
        private readonly commands: CommandBus
    ) {}

    onApplicationBootstrap() : void
    {
        this.consumer = new RabbitMqConsumer({
            url: this.config.get('RABBITMQ_URL', { infer: true }),
            queue: QUEUE,
            bindings: [ORDER_PLACED, RELEASE_STOCK],
            maxAttempts: this.config.get('CONSUMER_MAX_ATTEMPTS', { infer: true }),
            retryDelayMs: this.config.get('CONSUMER_RETRY_DELAY_MS', { infer: true }),
            handler: (message) => this.handle(message)
        });

        this.consumer.start();
    }

    async onApplicationShutdown(_signal?: string) : Promise<void>
    {
        await this.consumer?.stop();
    }

    private async handle(message: IncomingMessage): Promise<void>
    {
        await this.inbox.process(QUEUE, message.messageId, () => this.dispatch(message) );
    }

    private async dispatch(message: IncomingMessage): Promise<void>
    {
        switch (message.type)
        {
            case ORDER_PLACED:
            {
                const order = this.parse(orderPlacedPayloadSchema, message.payload);
                return this.commands.execute(
                    new ReserveStockCommand(
                        order.orderId,
                        order.lines.map((l) => ({ productId: l.productId, quantity: l.quantity }))
                    )
                );
            }
            case RELEASE_STOCK: 
            {
                const { orderId } = this.parse(releaseStockPayloadSchema, message.payload);
                return this.commands.execute(new ReleaseStockCommand(orderId));
            }
            default:
                throw new PoisonMessageError(`Unexpected message type ${message.type}`);
        }
    }

    private parse<T>(schema: z.ZodType<T>, payload: unknown): T
    {
        const result = schema.safeParse(payload);

        if (!result.success)
        {
            throw new PoisonMessageError(`Invalid payload: ${result.error.message}`);
        }

        return result.data;
    }
}