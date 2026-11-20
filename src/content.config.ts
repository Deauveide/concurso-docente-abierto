import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { esquemaFuente } from './lib/esquemas';

const fuentes = defineCollection({
  loader: glob({ pattern: '**/*.yaml', base: './src/content/fuentes' }),
  schema: esquemaFuente,
});

export const collections = { fuentes };
