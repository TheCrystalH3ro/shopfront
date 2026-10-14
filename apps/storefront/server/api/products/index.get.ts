import type { ProductView } from '#shared/types/product'
import { toHttpError } from '~~/server/utils/catalog';

export default defineEventHandler(async() => 
{
    const { catalogApiUrl } = useRuntimeConfig();

    try {
        return await $fetch<ProductView[]>(`${catalogApiUrl}/products`);
    } catch (error) {
        throw toHttpError(error);
    }
});