import { Module } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import { CqrsModule } from "@nestjs/cqrs";
import { TypeOrmModule } from "@nestjs/typeorm";
import { Env } from "./config/env.schema";
import { PaymentOrmEntity } from "./infrastructure/persistence/payment.orm.entity";
import { OutboxMessageOrmEntity } from "./infrastructure/persistence/outbox-message.orm.entity";
import { ProcessPaymentHandler } from "./application/payment/process-payment.handler";
import { TypeOrmUnitOfWork } from "./infrastructure/database/typeorm-unit-of-work";
import { PAYMENT_REPOSITORY } from "./domain/payment/payment-repository";
import { TypeOrmPaymentRepository } from "./infrastructure/persistence/typeorm-payment.repository";
import { PAYMENT_GATEWAY } from "./application/ports/payment-gateway";
import { FakePaymentGateway } from "./infrastructure/gateway/fake-payment.gateway";
import { CLOCK } from "./application/ports/clock";
import { SystemClock } from "./infrastructure/clock/system-clock";
import { PaymentCommandsListener } from "./infrastructure/messaging/payment-commands.listener";
import { TypeOrmOutboxStore } from "./infrastructure/messaging/typeorm-outbox.store";
import { RabbitMqPublisher } from "./infrastructure/messaging/rabbitmq.publisher";
import { OutboxRelay } from "./infrastructure/messaging/outbox-relay";

@Module({
    imports: [
        CqrsModule.forRoot(),
        TypeOrmModule.forRootAsync({
            inject: [ConfigService],
            useFactory: (config: ConfigService<Env, true>) => ({
                type: 'postgres',
                url: config.get('DATABASE_URL', { infer: true }),
                entities: [PaymentOrmEntity, OutboxMessageOrmEntity],
                synchronize: false
            })
        })
    ],
    providers: [
        ProcessPaymentHandler,
        TypeOrmUnitOfWork,
        { provide: PAYMENT_REPOSITORY, useClass: TypeOrmPaymentRepository },
        { provide: PAYMENT_GATEWAY, useClass: FakePaymentGateway },
        { provide: CLOCK, useClass: SystemClock },
        PaymentCommandsListener,
        TypeOrmOutboxStore,
        RabbitMqPublisher,
        OutboxRelay
    ]
})
export class PaymentModule {}