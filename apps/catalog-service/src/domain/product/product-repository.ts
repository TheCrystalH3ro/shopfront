import { Product } from "./product";
import { ProductId } from "./product-id";
import { Sku } from "./sku";

export interface ProductRepository
{
    save(product: Product) : Promise<void>;
    findById(id: ProductId) : Promise<Product | null>;
    findBySku(sku: Sku) : Promise<Product | null>;
}

export const PRODUCT_REPOSITORY = Symbol('PRODUCT_REPOSITORY');