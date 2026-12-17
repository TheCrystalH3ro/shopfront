import { Injectable, OnApplicationBootstrap, OnApplicationShutdown } from "@nestjs/common";
import { IncomingMessage, PoisonMessageError, RabbitMqConsumer } from "./rabbitmq.consumer";
import { ConfigService } from "@nestjs/config";
import { Env } from "../../config/env.schema";
import { CommandBus } from "@nestjs/cqrs";
import { PROCESS_PAYMENT, processPaymentPayloadSchema } from "@shopfront/contracts";
import { ProcessPaymentCommand } from "../../application/payment/process-payment.command";

const QUEUE = 'payment.commands';

@Injectable()
export class PaymentCommandsListener implements OnApplicationBootstrap, OnApplicationShutdown
{
    private consumer?: RabbitMqConsumer;

    constructor(
        private readonly config: ConfigService<Env, true>,
        private readonly commands: CommandBus
    ) {}

    onApplicationBootstrap() : void
    {
        this.consumer = new RabbitMqConsumer({
            url: this.config.get('RABBITMQ_URL', { infer: true }),
            queue: QUEUE,
            bindings: [PROCESS_PAYMENT],
            maxAttempts: this.config.get('CONSUMER_MAX_ATTEMPTS', { infer: true }),
            retryDelayMs: this.config.get('CONSUMER_RETRY_DELAY_MS', { infer: true }),
            handler: (message) => this.handle(message)
        });
        this.consumer.start();
    }

    async onApplicationShutdown() : Promise<void>
    {
        await this.consumer?.stop();
    }

    private async handle(message: IncomingMessage): Promise<void>
    {
        if (message.type !== PROCESS_PAYMENT)
        {
            throw new PoisonMessageError(`Unexpected message type ${message.type}`);
        }

        const parsed = processPaymentPayloadSchema.safeParse(message.payload);

        if (!parsed.success)
        {
            throw new PoisonMessageError(`Invalid payload: ${parsed.error.message}`);
        }

        const { orderId, amountInCents, currency } = parsed.data;

        await this.commands.execute(new ProcessPaymentCommand(orderId, amountInCents, currency));
    }
}