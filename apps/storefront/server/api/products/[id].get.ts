import type { ProductView } from "#shared/types/product";
import { toHttpError } from "~~/server/utils/catalog";

export default defineEventHandler(async (event) => 
{
    const id = getRouterParam(event, 'id');
    const { catalogApiUrl } = useRuntimeConfig();

    try {
        return await $fetch<ProductView>(
            `${catalogApiUrl}/products/${encodeURIComponent(id ?? '')}`
        )
    } catch (error) {
        throw toHttpError(error);
    }
})