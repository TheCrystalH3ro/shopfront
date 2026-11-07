import { Injectable } from "@nestjs/common";
import z from "zod";
import { CatalogProduct, ProductCatalogGateway } from "../../application/ports/product-catalog-gateway";
import { ConfigService } from "@nestjs/config";
import { Env } from "../../config/env.schema";

const catalogProductSchema = z.object(
{
    id: z.string(),
    sku: z.string(),
    priceInCents: z.number().int().nonnegative(),
    currency: z.string().length(3),
    status: z.literal('PUBLISHED')
});

@Injectable()
export class HttpProductCatalogGateway implements ProductCatalogGateway
{
    constructor(private readonly config: ConfigService<Env, true>) {}

    async findSellable(productId: string): Promise<CatalogProduct | null> 
    {
        const baseUrl = this.config.get('CATALOG_API_URL', { infer: true });
        const response = await fetch(`${baseUrl}/products/${encodeURIComponent(productId)}`, {
            signal: AbortSignal.timeout(3000)
        });

        if (response.status === 404 || response.status === 400)
            return null;

        if (!response.ok)
            throw new Error(`Catalog responded with ${response.status}`);

        const parsed = catalogProductSchema.safeParse(await response.json());

        if (!parsed.success)
            return null;

        const { id, sku, priceInCents, currency } = parsed.data;

        return { id, sku, priceInCents, currency };
    }
}