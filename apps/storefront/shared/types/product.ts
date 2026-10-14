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