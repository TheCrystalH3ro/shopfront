import { Money } from "../../../domain/product/money";
import { Product } from "../../../domain/product/product";
import { ProductId } from "../../../domain/product/product-id";
import { ProductName } from "../../../domain/product/product-name";
import { Sku } from "../../../domain/product/sku";
import { ProductOrmEntity } from "./product.orm-entity";

export const toOrm = (product: Product): ProductOrmEntity => 
{
    const row = new ProductOrmEntity();

    row.id = product.id.value;
    row.sku = product.sku.value;
    row.name = product.name.value;
    row.description = product.description;
    row.priceInCents = product.price.amountInCents;
    row.currency = product.price.currency;
    row.status = product.status;

    return row;
};

export const toDomain = (row: ProductOrmEntity): Product =>
    Product.reconstitute(
    {
        id: ProductId.fromString(row.id),
        sku: Sku.create(row.sku),
        name: ProductName.create(row.name),
        description: row.description,
        price: Money.create(row.priceInCents, row.currency),
        status: row.status
    });