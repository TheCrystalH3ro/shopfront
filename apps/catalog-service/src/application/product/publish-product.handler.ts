import { CommandHandler, ICommandHandler } from "@nestjs/cqrs";
import { PublishProductCommand } from "./publish-product.command";
import { Inject } from "@nestjs/common";
import { PRODUCT_REPOSITORY } from "../../domain/product/product-repository";
import type { ProductRepository } from "../../domain/product/product-repository";
import { DOMAIN_EVENT_PUBLISHER } from "../ports/domain-event-publisher";
import type { DomainEventPublisher } from "../ports/domain-event-publisher";
import { ProductId } from "../../domain/product/product-id";
import { NotFoundError } from "../../shared/domain/not-found-error";

@CommandHandler(PublishProductCommand)
export class PublishProductHandler implements ICommandHandler<PublishProductCommand>
{
    constructor(
        @Inject(PRODUCT_REPOSITORY) private readonly products: ProductRepository,
        @Inject(DOMAIN_EVENT_PUBLISHER) private readonly events: DomainEventPublisher
    ) {}

    async execute(command: PublishProductCommand): Promise<void> 
    {
        const product = await this.products.findById(ProductId.fromString(command.productId));

        if (!product)
        {
            throw new NotFoundError('PRODUCT_NOT_FOUND', 'Product does not exist');
        }

        product.publish();

        await this.products.save(product);
        await this.events.publish(product.pullEvents());
    }
}