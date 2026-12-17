import { Module } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import { CqrsModule } from "@nestjs/cqrs";
import { TypeOrmModule } from "@nestjs/typeorm";
import { Env } from "./config/env.schema";
import { OrderOrmEntity } from "./infrastructure/persistence/order.orm-entity";
import { OutboxMessageOrmEntity } from "./infrastructure/persistence/outbox-message.orm.entity";
import { OrderController } from "./presentation/order.controller";
import { PlaceOrderHandler } from "./application/order/place-order.handler";
import { GetOrderHandler } from "./application/order/get-order.handler";
import { ORDER_REPOSITORY } from "./domain/order/order-repository";
import { TypeOrmOrderRepository } from "./infrastructure/persistence/typeorm-order.repository";
import { ORDER_READ_MODEL } from "./application/ports/order-read-model";
import { TypeOrmOrderReadModel } from "./infrastructure/persistence/typeorm-order.read-model";
import { PRODUCT_CATALOG_GATEWAY } from "./application/ports/product-catalog-gateway";
import { HttpProductCatalogGateway } from "./infrastructure/catalog/http-product-catalog.gateway";
import { CLOCK } from "./application/ports/clock";
import { SystemClock } from "./infrastructure/clock/system-clock";
import { TypeOrmOutboxStore } from "./infrastructure/messaging/typeorm-outbox.store";
import { RabbitMqPublisher } from "./infrastructure/messaging/rabbitmq.publisher";
import { OutboxRelay } from "./infrastructure/messaging/outbox-relay";
import { TypeOrmUnitOfWork } from "./infrastructure/database/typeorm-unit-of-work";
import { InboxProcessor } from "./infrastructure/messaging/inbox-processor";
import { OrderSaga } from "./application/order/order-saga";
import { MESSAGE_OUTBOX } from "./application/ports/message-outbox";
import { TypeOrmMessageOutbox } from "./infrastructure/messaging/typeorm-message-outbox";
import { OrderSagaListener } from "./infrastructure/messaging/order-saga.listener";

@Module({
    imports: [
        CqrsModule.forRoot(),
        TypeOrmModule.forRootAsync({
            inject: [ConfigService],
            useFactory: (config: ConfigService<Env, true>) => ({
                type: 'postgres',
                url: config.get('DATABASE_URL', { infer: true }),
                entities: [OrderOrmEntity, OutboxMessageOrmEntity],
                synchronize: false
            }),
        }),
        TypeOrmModule.forFeature([OrderOrmEntity])
    ],
    controllers: [OrderController],
    providers: [
        PlaceOrderHandler,
        GetOrderHandler,
        { provide: ORDER_REPOSITORY, useClass: TypeOrmOrderRepository },
        { provide: ORDER_READ_MODEL, useClass: TypeOrmOrderReadModel },
        { provide: PRODUCT_CATALOG_GATEWAY, useClass: HttpProductCatalogGateway },
        { provide: MESSAGE_OUTBOX, useClass: TypeOrmMessageOutbox },
        { provide: CLOCK, useClass: SystemClock },
        TypeOrmOutboxStore,
        RabbitMqPublisher,
        OutboxRelay,
        TypeOrmUnitOfWork,
        InboxProcessor,
        OrderSaga,
        OrderSagaListener
    ]
})
export class OrderingModule {}