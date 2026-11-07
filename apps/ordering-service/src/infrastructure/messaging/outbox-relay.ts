import { Injectable, Logger, OnApplicationBootstrap, OnApplicationShutdown } from "@nestjs/common";
import { TypeOrmOutboxStore } from "./typeorm-outbox.store";
import { RabbitMqPublisher } from "./rabbitmq.publisher";
import { ConfigService } from "@nestjs/config";
import { Env } from "../../config/env.schema";

const BATCH_SIZE = 50;

@Injectable()
export class OutboxRelay implements OnApplicationBootstrap, OnApplicationShutdown
{
    private readonly logger = new Logger(OutboxRelay.name);
    private timer?: NodeJS.Timeout;
    private running = false;

    constructor(
        private readonly store: TypeOrmOutboxStore,
        private readonly publisher: RabbitMqPublisher,
        private readonly config: ConfigService<Env, true>
    ) {}

    onApplicationBootstrap() : void 
    {
        const interval = this.config.get('OUTBOX_POLL_MS', { infer: true });
        this.timer = setInterval(() => void this.tick(), interval);  
    }

    onApplicationShutdown()
    {
        clearInterval(this.timer);
    }

    private async tick(): Promise<void>
    {
        if (this.running)
            return;

        this.running = true;

        try {
            let delivered: number;

            do {
                delivered = await this.store.dispatchPending(BATCH_SIZE, (m) => this.publisher.publish(m));
            } while (delivered === BATCH_SIZE);
        } catch (error) {
            this.logger.error(`Outbox dispatch failed ${String(error)}`);
        } finally {
            this.running = false;
        }
    }
}