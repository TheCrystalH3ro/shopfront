import { CommandHandler, ICommandHandler } from "@nestjs/cqrs";
import { PlaceOrderCommand } from "./place-order.command";
import { Inject } from "@nestjs/common";
import { ORDER_REPOSITORY} from "../../domain/order/order-repository";
import type { OrderRepository } from "../../domain/order/order-repository";
import { PRODUCT_CATALOG_GATEWAY } from "../ports/product-catalog-gateway";
import type { ProductCatalogGateway } from "../ports/product-catalog-gateway";
import { CLOCK } from "../ports/clock";
import type { Clock} from "../ports/clock";
import { DomainError } from "../../shared/domain/domain-error";
import { OrderLine } from "../../domain/order/order-line";
import { Quantity } from "../../domain/order/quantity";
import { Money } from "../../domain/order/money";
import { Order } from "../../domain/order/order";
import { OrderId } from "../../domain/order/order-id";

@CommandHandler(PlaceOrderCommand)
export class PlaceOrderHandler implements ICommandHandler<PlaceOrderCommand>
{
    constructor(
        @Inject(ORDER_REPOSITORY) private readonly orders: OrderRepository,
        @Inject(PRODUCT_CATALOG_GATEWAY) private readonly catalog: ProductCatalogGateway,
        @Inject(CLOCK) private readonly clock: Clock
    ) {}

    async execute(command: PlaceOrderCommand): Promise<{ id: string; }> 
    {
        const lines = await Promise.all(
            command.lines.map(async (requested) => 
            {
                const product = await this.catalog.findSellable(requested.productId);
                
                if (!product)
                {
                    throw new DomainError(
                        'PRODUCT_NOT_AVAILABLE',
                        `Product ${requested.productId} is not available`
                    );
                }

                return OrderLine.create(
                {
                    productId: product.id,
                    sku: product.sku,
                    quantity: Quantity.create(requested.quantity),
                    unitPrice: Money.create(product.priceInCents, product.currency)
                });
            })
        );

        const order = Order.place(
        {
            id: OrderId.generate(),
            customerId: command.customerId,
            lines,
            placedAt: this.clock.now()
        });

        await this.orders.save(order);

        return { id: order.id.value };
    }
}