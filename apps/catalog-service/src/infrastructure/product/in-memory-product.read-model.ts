import { Injectable } from "@nestjs/common";
import { ProductReadModel, ProductView } from "../../application/ports/product-read-model";
import { ProductState } from "../../domain/product/product";
import { InMemoryProductRepository } from "./in-memory-product.repository";

const toView = (s: ProductState): ProductView => (
{
    id: s.id.value,
    sku: s.sku.value,
    name: s.name.value,
    description: s.description,
    priceInCents: s.price.amountInCents,
    currency: s.price.currency,
    status: s.status
});

@Injectable()
export class InMemoryProductReadModel implements ProductReadModel
{
    constructor(private readonly repository: InMemoryProductRepository) {}

    async findPublishedById(id: string): Promise<ProductView | null> 
    {
        const state = this.repository.allStates().find((s) => s.id.value === id && s.status === 'PUBLISHED');
        return state ? toView(state) : null;
    }

    async listPublished(): Promise<ProductView[]> 
    {
        return this.repository.allStates().filter((s) => s.status === 'PUBLISHED').map(toView);    
    }
}