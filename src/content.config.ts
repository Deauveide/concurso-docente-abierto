import { existsSync } from 'node:fs';
import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import type { Loader } from 'astro/loaders';
import {
  esquemaFicha,
  esquemaFuente,
  esquemaLeccion,
  esquemaPregunta,
  esquemaCaso,
  esquemaTarjeta,
} from './lib/esquemas';
import { idConcursoActivo } from './motor/elegir-paquete.mjs';

const CONTENIDO = `./concursos/${idConcursoActivo()}/contenido`;

/**
 * Lee `concursos/<id activo>/contenido/<colección>`. Si el paquete no tiene esa carpeta,
 * la colección queda vacía: el cargador `glob` avisaría en cada build, este no dice nada.
 */
function cargador(coleccion: string, pattern: string): Loader {
  const base = `${CONTENIDO}/${coleccion}`;
  if (existsSync(base)) return glob({ pattern, base });
  return {
    name: 'coleccion-vacia',
    load: async ({ store }) => {
      // Poner y quitar una entrada deja la colección registrada y vacía, así que
      // `getCollection` devuelve [] sin avisar que "no existe o está vacía".
      store.clear();
      store.set({ id: 'vacia', data: {} });
      store.delete('vacia');
    },
  };
}

const fuentes = defineCollection({
  loader: cargador('fuentes', '**/*.yaml'),
  schema: esquemaFuente,
});

const lecciones = defineCollection({
  loader: cargador('lecciones', '**/*.mdx'),
  schema: esquemaLeccion,
});

const fichas = defineCollection({
  loader: cargador('fichas', '*.mdx'),
  schema: esquemaFicha,
});

const preguntas = defineCollection({
  loader: cargador('preguntas', '**/*.yaml'),
  schema: esquemaPregunta,
});

const casos = defineCollection({
  loader: cargador('casos', '**/*.yaml'),
  schema: esquemaCaso,
});

const tarjetas = defineCollection({
  loader: cargador('tarjetas', '**/*.yaml'),
  schema: esquemaTarjeta,
});

export const collections = { fuentes, lecciones, fichas, preguntas, casos, tarjetas };
