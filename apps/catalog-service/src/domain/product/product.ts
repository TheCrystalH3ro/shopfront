import { AggregateRoot } from "../../shared/domain/aggregate-root";
import { DomainError } from "../../shared/domain/domain-error";
import { ProductCreated } from "./events/product-created.event";
import { ProductPriceChanged } from "./events/product-price-changed.event";
import { ProductPublished } from "./events/product-published.event";
import { Money } from "./money";
import { ProductId } from "./product-id";
import { ProductName } from "./product-name";
import { Sku } from "./sku";

export type ProductStatus = 'DRAFT' | 'PUBLISHED' | 'ARCHIVED';

export interface ProductState
{
    id: ProductId;
    sku: Sku;
    name: ProductName;
    description: string;
    price: Money;
    status: ProductStatus;
}

export class Product extends AggregateRoot
{
    private constructor(private state: ProductState) 
    {
        super();
    }

    static create(input: Omit<ProductState, 'status'>): Product
    {
        const product = new Product({ ...input, status: 'DRAFT' });
        product.addEvent(new ProductCreated(input.id.value, input.sku.value, input.name.value));
        return product;
    }

    static reconstitute(state: ProductState): Product
    {
        return new Product(state);
    }

    get id(): ProductId
    {
        return this.state.id;
    }

    get sku(): Sku
    {
        return this.state.sku;
    }

    get name(): ProductName
    {
        return this.state.name;
    }

    get description(): string
    {
        return this.state.description;
    }

    get price(): Money
    {
        return this.state.price;
    }

    get status(): ProductStatus
    {
        return this.state.status;
    }

    rename(name: ProductName) : void
    {
        this.assertNotArchived();
        this.state = { ...this.state, name };
    }

    changePrice(newPrice: Money) : void
    {
        this.assertNotArchived();

        if (this.state.price.equals(newPrice))
        {
            return;
        }

        if (this.state.status === 'PUBLISHED' && !newPrice.isGreaterThanZero())
        {
            throw new DomainError('PRODUCT_PRICE_REQUIRED', 'A published product must have a price greater than zero');
        }

        const oldPrice = this.state.price;

        this.state = { ...this.state, price: newPrice };

        this.addEvent(
            new ProductPriceChanged(
                this.id.value,
                { amountInCents: oldPrice.amountInCents, currency: oldPrice.currency },
                { amountInCents: newPrice.amountInCents, currency: newPrice.currency }
            )
        );
    }

    publish() : void
    {
        this.assertNotArchived();

        if (this.state.status === 'PUBLISHED')
        {
            return;
        }

        if (!this.state.price.isGreaterThanZero())
        {
            throw new DomainError('PRODUCT_PRICE_REQUIRED', 'Product can be published only with a price greater than zero');
        }

        this.state = { ...this.state, status: 'PUBLISHED' };
        this.addEvent(new ProductPublished(this.id.value, this.sku.value));
    }

    archive(): void
    {
        this.state = { ...this.state, status: 'ARCHIVED' };
    }

    private assertNotArchived() : void
    {
        if (this.state.status === 'ARCHIVED')
        {
            throw new DomainError('PRODUCT_ARCHIVED', 'Archived product cannot be modified');
        }
    }
}