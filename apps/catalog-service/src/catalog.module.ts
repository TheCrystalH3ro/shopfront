import { Module } from "@nestjs/common";
import { CqrsModule } from "@nestjs/cqrs";
import { ProductController } from "./presentation/product/product.controller";
import { CreateProductHandler } from "./application/product/create-product.handler";
import { PublishProductHandler } from "./application/product/publish-product.handler";
import { ChangeProductPriceHandler } from "./application/product/change-product-price.handler";
import { GetProductHandler } from "./application/product/get-product.handler";
import { ListProductsHandler } from "./application/product/list-products.handler";
import { InMemoryProductRepository } from "./infrastructure/product/in-memory-product.repository";
import { PRODUCT_REPOSITORY } from "./domain/product/product-repository";
import { PRODUCT_READ_MODEL } from "./application/ports/product-read-model";
import { InMemoryProductReadModel } from "./infrastructure/product/in-memory-product.read-model";
import { DOMAIN_EVENT_PUBLISHER } from "./application/ports/domain-event-publisher";
import { LoggingDomainEventPublisher } from "./infrastructure/logging-domain-event.publisher";

const handlers = [
    CreateProductHandler,
    PublishProductHandler,
    ChangeProductPriceHandler,
    GetProductHandler,
    ListProductsHandler
];

@Module({
    imports: [CqrsModule.forRoot()],
    controllers: [ProductController],
    providers: [
        ...handlers,
        InMemoryProductRepository,
        { provide: PRODUCT_REPOSITORY, useExisting: InMemoryProductRepository },
        { provide: PRODUCT_READ_MODEL, useClass: InMemoryProductReadModel },
        { provide: DOMAIN_EVENT_PUBLISHER, useClass: LoggingDomainEventPublisher }
    ]
})
export class CatalogModule {}