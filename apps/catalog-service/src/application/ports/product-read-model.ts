export interface ProductView
{
    id: string;
    sku: string;
    name: string;
    description: string;
    priceInCents: number;
    currency: string;
    status: 'DRAFT' | 'PUBLISHED' | 'ARCHIVED';
}

export interface ProductReadModel
{
    findPublishedById(id: string): Promise<ProductView | null>;
    listPublished(): Promise<ProductView[]>;
}

export const PRODUCT_READ_MODEL = Symbol('PRODUCT_READ_MODEL');