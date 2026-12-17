import { Injectable, OnApplicationBootstrap, OnApplicationShutdown } from "@nestjs/common";
import { IncomingMessage, PoisonMessageError, RabbitMqConsumer } from "./rabbitmq.consumer";
import { ConfigService } from "@nestjs/config";
import { Env } from "../../config/env.schema";
import { InboxProcessor } from "./inbox-processor";
import { OrderSaga } from "../../application/order/order-saga";
import { PAYMENT_FAILED, PAYMENT_SUCCEEDED, paymentFailedPayloadSchema, paymentSucceededPayloadSchema, STOCK_REJECTED, STOCK_RELEASED, STOCK_RESERVED, stockRejectedPayloadSchema, stockReleasedPayloadSchema, stockReservedPayloadSchema } from "@shopfront/contracts";
import z from "zod";

const QUEUE = 'ordering.saga-events';

@Injectable()
export class OrderSagaListener implements OnApplicationBootstrap, OnApplicationShutdown
{
    private consumer?: RabbitMqConsumer;

    constructor(
        private readonly config: ConfigService<Env, true>,
        private readonly inbox: InboxProcessor,
        private readonly saga: OrderSaga
    ) {}

    onApplicationBootstrap(): void 
    {
        this.consumer = new RabbitMqConsumer(
        {
            url: this.config.get('RABBITMQ_URL', { infer: true }),
            queue: QUEUE,
            bindings: [STOCK_RESERVED, STOCK_REJECTED, STOCK_RELEASED, PAYMENT_SUCCEEDED, PAYMENT_FAILED],
            maxAttempts: this.config.get('CONSUMER_MAX_ATTEMPTS', { infer: true }),
            retryDelayMs: this.config.get('CONSUMER_RETRY_DELAY_MS', { infer: true }),
            handler: (message) => this.inbox.process(QUEUE, message.messageId, () => this.dispatch(message)).then(() => undefined)
        });

        this.consumer.start();
    }

    async onApplicationShutdown(): Promise<void>
    {
        await this.consumer?.stop();
    }

    private async dispatch(message: IncomingMessage): Promise<void>
    {
        switch (message.type)
        {
            case STOCK_RESERVED:
                return this.saga.onStockReserved(this.parse(stockReservedPayloadSchema, message.payload).orderId);
            case STOCK_REJECTED:
            {
                const p = this.parse(stockRejectedPayloadSchema, message.payload);
                return this.saga.onStockRejected(p.orderId, p.reasons);
            }
            case STOCK_RELEASED:
                return this.saga.onStockReleased(this.parse(stockReleasedPayloadSchema, message.payload).orderId);
            case PAYMENT_SUCCEEDED:
                return this.saga.onPaymentSucceeded(this.parse(paymentSucceededPayloadSchema, message.payload).orderId);
            case PAYMENT_FAILED:
            {
                const p = this.parse(paymentFailedPayloadSchema, message.payload);
                return this.saga.onPaymentFailed(p.orderId, p.reason);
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