import { Module } from "@nestjs/common";
import { CqrsModule } from "@nestjs/cqrs";
import { ProductController } from "./presentation/product/product.controller";
import { CreateProductHandler } from "./application/product/create-product.handler";
import { PublishProductHandler } from "./application/product/publish-product.handler";
import { ChangeProductPriceHandler } from "./application/product/change-product-price.handler";
import { GetProductHandler } from "./application/product/get-product.handler";
import { ListProductsHandler } from "./application/product/list-products.handler";
import { PRODUCT_REPOSITORY } from "./domain/product/product-repository";
import { PRODUCT_READ_MODEL } from "./application/ports/product-read-model";
import { DOMAIN_EVENT_PUBLISHER } from "./application/ports/domain-event-publisher";
import { LoggingDomainEventPublisher } from "./infrastructure/logging-domain-event.publisher";
import { TypeOrmModule } from "@nestjs/typeorm";
import { ConfigService } from "@nestjs/config";
import { Env } from "./config/env.schema";
import { ProductOrmEntity } from "./infrastructure/product/persistence/product.orm-entity";
import { TypeOrmProductRepository } from "./infrastructure/product/typeorm-product.repository";
import { TypeOrmProductReadModel } from "./infrastructure/product/typeorm-product.read-model";

const handlers = [
    CreateProductHandler,
    PublishProductHandler,
    ChangeProductPriceHandler,
    GetProductHandler,
    ListProductsHandler
];

@Module({
    imports: [
        CqrsModule.forRoot(),
        TypeOrmModule.forRootAsync({
            inject: [ConfigService],
            useFactory: (config: ConfigService<Env, true>) => (
            {
                type: 'postgres',
                url: config.get('DATABASE_URL', { infer: true }),
                entities: [ProductOrmEntity],
                synchronize: false
            })
        }),
        TypeOrmModule.forFeature([ProductOrmEntity])
    ],
    controllers: [ProductController],
    providers: [
        ...handlers,
        { provide: PRODUCT_REPOSITORY, useClass: TypeOrmProductRepository },
        { provide: PRODUCT_READ_MODEL, useClass: TypeOrmProductReadModel },
        { provide: DOMAIN_EVENT_PUBLISHER, useClass: LoggingDomainEventPublisher }
    ]
})
export class CatalogModule {}