import { Injectable, OnApplicationBootstrap, OnApplicationShutdown } from "@nestjs/common";
import { IncomingMessage, PoisonMessageError, RabbitMqConsumer } from "./rabbitmq.consumer";
import { ConfigService } from "@nestjs/config";
import { Env } from "../../config/env.schema";
import { InboxProcessor } from "./inbox-processor";
import { CommandBus } from "@nestjs/cqrs";
import { ORDER_PLACED, orderPlacedPayloadSchema } from "@shopfront/contracts";
import { ReserveStockCommand } from "../../application/stock/reserve-stock.command";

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
            bindings: [ORDER_PLACED],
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
        if (message.type !== ORDER_PLACED)
        {
            throw new PoisonMessageError(`Unexpected message type ${message.type}`);
        }

        const parsed = orderPlacedPayloadSchema.safeParse(message.payload);

        if (!parsed.success)
        {
            throw new PoisonMessageError(`Invalid OrderPlaced payload: ${parsed.error.message}`);
        }

        const order = parsed.data;

        await this.inbox.process(QUEUE, message.messageId, () => 
            this.commands.execute(
                new ReserveStockCommand(
                    order.orderId,
                    order.lines.map((l) => ({ productId: l.productId, quantity: l.quantity }))
                )
            )
        );
    }
}