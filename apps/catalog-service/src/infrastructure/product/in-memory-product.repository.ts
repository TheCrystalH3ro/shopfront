import { Injectable } from "@nestjs/common";
import { Product, ProductState } from "../../domain/product/product";
import { ProductId } from "../../domain/product/product-id";
import { ProductRepository } from "../../domain/product/product-repository";
import { Sku } from "../../domain/product/sku";
import { DomainError } from "../../shared/domain/domain-error";

@Injectable()
export class InMemoryProductRepository implements ProductRepository
{
    private readonly store = new Map<string, ProductState>();

    async save(product: Product): Promise<void>
    {
        for (const other of this.store.values())
        {
            if (other.sku.equals(product.sku) && !other.id.equals(product.id))
            {
                throw new DomainError('SKU_ALREADY_EXISTS', `SKU ${product.sku.value} already exists`);
            }
        }

        this.store.set(product.id.value, 
        {
            id: product.id,
            sku: product.sku,
            name: product.name,
            description: product.description,
            price: product.price,
            status: product.status
        });
    }

    async findById(id: ProductId): Promise<Product | null> 
    {
        const state = this.store.get(id.value);
        return state ? Product.reconstitute({ ...state }) : null;
    }

    async findBySku(sku: Sku): Promise<Product | null> 
    {
        for (const state of this.store.values())
        {
            if (state.sku.equals(sku))
                return Product.reconstitute({ ...state });
        }

        return null;
    }

    allStates(): ProductState[]
    {
        return [...this.store.values()];
    }
}