// https://nuxt.com/docs/api/configuration/nuxt-config
export default defineNuxtConfig({
  compatibilityDate: '2025-07-15',
  devServer: { port: 3001 },
  runtimeConfig: {
    catalogApiUrl: 'http://localhost:3000',
  },
  routeRules: {
    '/': { redirect: '/products' },
  },
  devtools: { enabled: true },
});
