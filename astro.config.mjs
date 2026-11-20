import { defineConfig } from 'astro/config';
import mdx from '@astrojs/mdx';
import preact from '@astrojs/preact';

export default defineConfig({
  site: 'https://deauveide.github.io',
  base: '/concurso-docente-abierto',
  trailingSlash: 'always',
  integrations: [mdx(), preact()],
});
