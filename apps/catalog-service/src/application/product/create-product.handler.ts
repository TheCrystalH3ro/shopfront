import { CommandHandler, ICommandHandler } from "@nestjs/cqrs";
import { CreateProductCommand } from "./create-product.command";
import { Inject } from "@nestjs/common";
import { PRODUCT_REPOSITORY } from "../../domain/product/product-repository";
import type { ProductRepository } from "../../domain/product/product-repository";
import { DOMAIN_EVENT_PUBLISHER } from "../ports/domain-event-publisher";
import type { DomainEventPublisher } from "../ports/domain-event-publisher";
import { Sku } from "../../domain/product/sku";
import { DomainError } from "../../shared/domain/domain-error";
import { Product } from "../../domain/product/product";
import { ProductId } from "../../domain/product/product-id";
import { ProductName } from "../../domain/product/product-name";
import { Money } from "../../domain/product/money";

@CommandHandler(CreateProductCommand)
export class CreateProductHandler implements ICommandHandler<CreateProductCommand>
{
    constructor(
        @Inject(PRODUCT_REPOSITORY) private readonly products: ProductRepository,
        @Inject(DOMAIN_EVENT_PUBLISHER) private readonly events: DomainEventPublisher
    ) {}

    async execute(command: CreateProductCommand): Promise<{ id: string; }> 
    {
        const sku = Sku.create(command.sku);

        if (await this.products.findBySku(sku))
        {
            throw new DomainError('SKU_ALREADY_EXISTS', `SKU ${sku.value} already exists`);
        }

        const product = Product.create(
        {
            id: ProductId.generate(),
            sku,
            name: ProductName.create(command.name),
            description: command.description,
            price: Money.create(command.priceInCents, command.currency)
        });

        await this.products.save(product);
        await this.events.publish(product.pullEvents());

        return { id: product.id.value };
    }
}