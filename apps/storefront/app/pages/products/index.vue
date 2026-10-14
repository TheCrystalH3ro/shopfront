<script setup lang="ts">
import type { ProductView } from '#shared/types/product';
import ProductCard from '~/components/ProductCard.vue';

const { data: products, error } = await useFetch<ProductView[]>('/api/products');

useSeoMeta({
    title: 'Products | Shopfront',
    description: 'Browse all products in Shopfront.'
});
</script>

<template>
    <section>
        <h1>Products</h1>
        <p v-if="error">Products are temporarily unavailable</p>
        <p v-else-if="!products?.length">No products yet.</p>
        <div v-else class="grid">
            <ProductCard v-for="product in products" :key="product.id" :product="product" />
        </div>
    </section>
</template>

<style scoped>
.grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(220px, 1fr)); gap: 1rem; }
</style>