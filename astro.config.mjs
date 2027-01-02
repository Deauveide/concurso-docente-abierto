import { defineConfig } from 'astro/config';
import mdx from '@astrojs/mdx';
import preact from '@astrojs/preact';
import { AstroPWAIntegration as AstroPWA } from '@vite-pwa/astro';
import { fileURLToPath } from 'node:url';
import { idConcursoActivo, leerPaqueteJson } from './src/motor/elegir-paquete.mjs';
import { paginasDelMotor } from './src/motor/paginas-del-motor.mjs';
import { paginasDelPaquete } from './src/motor/paginas-del-paquete.mjs';

// El paquete se elige al compilar: CONCURSO=<id> o el docente si no está.
const RAIZ = fileURLToPath(new URL('.', import.meta.url));
const ID_CONCURSO = idConcursoActivo(process.env, RAIZ);
const { sitio } = leerPaqueteJson(ID_CONCURSO, RAIZ);

export default defineConfig({
  site: new URL(sitio.urlBase).origin,
  base: sitio.base,
  trailingSlash: 'always',
  vite: {
    resolve: {
      alias: {
        '@concurso': fileURLToPath(new URL(`./concursos/${ID_CONCURSO}`, import.meta.url)),
        '@motor': fileURLToPath(new URL('./src', import.meta.url)),
      },
    },
  },
  integrations: [
    mdx(),
    preact(),
    paginasDelMotor(ID_CONCURSO),
    paginasDelPaquete(ID_CONCURSO),
    AstroPWA({
      registerType: 'autoUpdate',
      manifest: {
        name: sitio.nombre,
        short_name: sitio.nombreCorto,
        lang: sitio.idioma,
        start_url: `${sitio.base}/`,
        scope: `${sitio.base}/`,
        display: 'standalone',
        theme_color: sitio.colorTema,
        background_color: '#ffffff',
        icons: [
          { src: 'pwa-192x192.png', sizes: '192x192', type: 'image/png' },
          { src: 'pwa-512x512.png', sizes: '512x512', type: 'image/png' },
        ],
      },
      includeManifestIcons: false,
      generateSW: {
        globPatterns: ['**/*.{html,css,js,svg,png,json}'],
        // La integración precachea 404.html como "404/", y GitHub Pages responde 404 a esa dirección (no hay
        // 404/index.html). Workbox rechaza toda respuesta que no sea 200, la instalación falla y el worker
        // nunca se activa: nada abre sin conexión. Se deja fuera; sin red, una URL inexistente da el error
        // del navegador. Lo protege la prueba 1 de tests/e2e-paquetes/dos-sitios.spec.ts. El primer patrón es
        // el valor por defecto de Workbox, que se pierde al dar globIgnores.
        globIgnores: ['**/node_modules/**/*', '404.html'],
        // Sin respaldo de navegación: si no, el worker sirve la portada en cualquier URL fuera del precaché
        // (una dirección sin barra final, con parámetros o inexistente). Esas navegaciones van a la red.
        navigateFallback: null,
        // El cuestionario recibe el componente, el eje y el modo en la dirección ("Ejes por repasar", acción del día).
        // Se ignoran al buscar en el precaché para que esa página abra sin conexión.
        ignoreURLParametersMatching: [/^utm_/, /^fbclid$/, /^componente$/, /^ejes?$/, /^modo$/],
        // Apagado siempre: el docente y el CAR se publican en el mismo origen y el CAR vive dentro del alcance
        // docente (car/). La limpieza de Workbox borra al activarse todo caché "-precache-" cuyo nombre contenga
        // el alcance del worker, y el nombre del precaché CAR contiene el alcance docente: activar el worker
        // docente borraría el precaché CAR y el CAR dejaría de abrir sin conexión. Esa limpieza solo sirve para
        // cachés de versiones viejas de Workbox. Lo protege tests/e2e-paquetes/dos-sitios.spec.ts.
        cleanupOutdatedCaches: false,
      },
    }),
  ],
});
