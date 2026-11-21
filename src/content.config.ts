import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { esquemaFicha, esquemaFuente, esquemaLeccion } from './lib/esquemas';

const fuentes = defineCollection({
  loader: glob({ pattern: '**/*.yaml', base: './src/content/fuentes' }),
  schema: esquemaFuente,
});

const lecciones = defineCollection({
  loader: glob({ pattern: '**/*.mdx', base: './src/content/lecciones' }),
  schema: esquemaLeccion,
});

const fichas = defineCollection({
  loader: glob({ pattern: '*.mdx', base: './src/content/fichas' }),
  schema: esquemaFicha,
});

export const collections = { fuentes, lecciones, fichas };
