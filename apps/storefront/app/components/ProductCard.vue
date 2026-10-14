<script setup lang="ts">
import type { ProductView } from '#shared/types/product';

defineProps<{ product: ProductView }>();
</script>

<template>
    <NuxtLink :to="`/products/${product.id}`" class="card">
        <h2 class="product-name">{{ product.name }}</h2>
        <p>{{ product.description }}</p>
        <strong>{{ formatPrice(product.priceInCents, product.currency) }}</strong>
    </NuxtLink>
</template>

<style>
.card { display: block; padding: 1rem; border: 1px solid #ddd; border-radius: 8px; text-decoration: none; color: inherit; }
</style>