import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import {
  esquemaFicha,
  esquemaFuente,
  esquemaLeccion,
  esquemaPregunta,
  esquemaCaso,
  esquemaTarjeta,
} from './lib/esquemas';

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

const preguntas = defineCollection({
  loader: glob({ pattern: '**/*.yaml', base: './src/content/preguntas' }),
  schema: esquemaPregunta,
});

const casos = defineCollection({
  loader: glob({ pattern: '**/*.yaml', base: './src/content/casos' }),
  schema: esquemaCaso,
});

const tarjetas = defineCollection({
  loader: glob({ pattern: '**/*.yaml', base: './src/content/tarjetas' }),
  schema: esquemaTarjeta,
});

export const collections = { fuentes, lecciones, fichas, preguntas, casos, tarjetas };
