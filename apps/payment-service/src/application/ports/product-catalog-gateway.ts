export interface CatalogProduct
{
    id: string;
    sku: string;
    priceInCents: number;
    currency: string;
}

export interface ProductCatalogGateway
{
    findSellable(productId: string): Promise<CatalogProduct | null>;
}

export const PRODUCT_CATALOG_GATEWAY = Symbol("PRODUCT_CATALOG_GATEWAY");