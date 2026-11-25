import { defineConfig } from 'astro/config';
import mdx from '@astrojs/mdx';
import preact from '@astrojs/preact';
import { AstroPWAIntegration as AstroPWA } from '@vite-pwa/astro';

export default defineConfig({
  site: 'https://deauveide.github.io',
  base: '/concurso-docente-abierto',
  trailingSlash: 'always',
  integrations: [
    mdx(),
    preact(),
    AstroPWA({
      registerType: 'autoUpdate',
      manifest: {
        name: 'Concurso Docente Abierto',
        short_name: 'Concurso Docente',
        lang: 'es-CO',
        start_url: '/concurso-docente-abierto/',
        scope: '/concurso-docente-abierto/',
        display: 'standalone',
        theme_color: '#1d4e89',
        background_color: '#ffffff',
        icons: [
          { src: 'pwa-192x192.png', sizes: '192x192', type: 'image/png' },
          { src: 'pwa-512x512.png', sizes: '512x512', type: 'image/png' },
        ],
      },
      includeManifestIcons: false,
      generateSW: {
        globPatterns: ['**/*.{html,css,js,svg,png,json}'],
        // Sin respaldo de navegación: si no, el worker sirve la portada en cualquier URL fuera del precaché
        // (una dirección sin barra final, con parámetros o inexistente). Esas navegaciones van a la red.
        navigateFallback: null,
        // El cuestionario recibe el componente y el eje en la dirección ("Ejes por repasar", acción del día).
        // Se ignoran al buscar en el precaché para que esa página abra sin conexión.
        ignoreURLParametersMatching: [/^utm_/, /^fbclid$/, /^componente$/, /^eje$/],
      },
    }),
  ],
});
