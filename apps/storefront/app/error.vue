<script setup lang="ts">
import type { NuxtError } from '#app';

defineProps<{ error: NuxtError }>();
const goHome = () => clearError({ redirect: '/products' })
</script>

<template>
    <div class="layout">
        <h1>{{ error.status === 404 ? 'Page not found' : 'Something went wrong' }}</h1>
        <button @click="goHome">Back to products</button>
    </div>
</template>