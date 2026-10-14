export function toHttpError(error: unknown)
{
    const status = (error as { statusCode?: number }).statusCode;

    if (status === 400 || status === 404)
    {
        return createError({ statusCode: 404, statusMessage: 'Product not found' });
    }

    return createError({ statusCode: 502, statusMessage: 'Catalog service unavailable' });
}