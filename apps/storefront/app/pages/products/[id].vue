<script setup lang="ts">
import type { ProductView } from '#shared/types/product'

const route = useRoute();
const { data: product, error } = await useFetch<ProductView>(
    () => `/api/products/${route.params.id}`
);

if (error.value)
{
    throw createError({
        status: error.value.status ?? 500,
        statusText: error.value.statusText,
        fatal: true
    })
}

useSeoMeta(
{
    title: () => (product.value ? `${product.value.name} | Shopfront` : 'Shopfront'),
    description: () => product.value?.description,
    ogTitle: () => product.value?.name,
    ogDescription: () => product.value?.description
})
</script>

<template>
    <article v-if="product">
        <NuxtLink to="/products">← Back</NuxtLink>
        <h1>{{ product.name }}</h1>
        <p>{{ product.description }}</p>
        <p><strong>{{ formatPrice(product.priceInCents, product.currency) }}</strong></p>
        <p>SKU: {{ product.sku }}</p>
    </article>
</template>