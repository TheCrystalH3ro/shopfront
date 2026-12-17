import { Module } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import { CqrsModule } from "@nestjs/cqrs";
import { TypeOrmModule } from "@nestjs/typeorm"
import { Env } from "./config/env.schema";
import { StockItemOrmEntity } from "./infrastructure/persistence/stock-item.orm.entity";
import { ReservationOrmEntity } from "./infrastructure/persistence/reservation.orm.entity";
import { OutboxMessageOrmEntity } from "./infrastructure/persistence/outbox-message.orm.entity";
import { ReserveStockHandler } from "./application/stock/reserve-stock.handler";
import { TypeOrmUnitOfWork } from "./infrastructure/database/typeorm-unit-of-work";
import { STOCK_ITEM_REPOSITORY } from "./domain/stock/stock-item-repository";
import { TypeOrmStockItemRepository } from "./infrastructure/persistence/typeorm-stock-item.repository";
import { RESERVATION_REPOSITORY } from "./domain/stock/reservation-repository";
import { TypeOrmReservationRepository } from "./infrastructure/persistence/typeorm-reservation.repository";
import { CLOCK } from "./application/ports/clock";
import { SystemClock } from "./infrastructure/clock/system-clock";
import { InboxProcessor } from "./infrastructure/messaging/inbox-processor";
import { OrderEventsListener } from "./infrastructure/messaging/order-events.listener";
import { TypeOrmOutboxStore } from "./infrastructure/messaging/typeorm-outbox.store";
import { RabbitMqPublisher } from "./infrastructure/messaging/rabbitmq.publisher";
import { OutboxRelay } from "./infrastructure/messaging/outbox-relay";
import { ReleaseStockHandler } from "./application/stock/release-stock.handler";

@Module({
    imports: [
        CqrsModule.forRoot(),
        TypeOrmModule.forRootAsync({
            inject: [ConfigService],
            useFactory: (config: ConfigService<Env, true>) => ({
                type: 'postgres',
                url: config.get('DATABASE_URL', { infer: true }),
                entities: [StockItemOrmEntity, ReservationOrmEntity, OutboxMessageOrmEntity],
                synchronize: false
            })
        })
    ],
    providers: [
        ReserveStockHandler,
        ReleaseStockHandler,
        TypeOrmUnitOfWork,
        { provide: STOCK_ITEM_REPOSITORY, useClass: TypeOrmStockItemRepository },
        { provide: RESERVATION_REPOSITORY, useClass: TypeOrmReservationRepository },
        { provide: CLOCK, useClass: SystemClock },
        InboxProcessor,
        OrderEventsListener,
        TypeOrmOutboxStore,
        RabbitMqPublisher,
        OutboxRelay
    ]
})
export class InventoryModule {}