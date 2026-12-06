// JavaScript plano: lo importa `astro.config.mjs`, que se carga antes de que exista Vite.
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

/** @typedef {import('./paquete').PaqueteJson} PaqueteJson */

const PAQUETE_POR_DEFECTO = 'docente-2026';
const ID_VALIDO = /^[a-z0-9-]+$/;

/**
 * El id del paquete que se compila: `CONCURSO` o el docente si no está.
 * Falla si el id no es válido o si su paquete no existe; nunca cae en silencio al docente.
 * @param {Record<string, string | undefined>} [env]
 * @param {string} [raiz]
 * @returns {string}
 */
export function idConcursoActivo(env = process.env, raiz = process.cwd()) {
  const id = env.CONCURSO ?? PAQUETE_POR_DEFECTO;
  const esperado = `concursos/${id}/paquete.json`;
  if (!ID_VALIDO.test(id)) {
    throw new Error(
      `CONCURSO="${id}" no es un id de paquete válido (solo minúsculas, números y guiones). Se esperaba ${esperado}.`,
    );
  }
  if (!existsSync(join(raiz, 'concursos', id, 'paquete.json'))) {
    throw new Error(`CONCURSO="${id}": no existe ${esperado}.`);
  }
  return id;
}

/**
 * Lee `concursos/<id>/paquete.json`.
 * @param {string} id
 * @param {string} [raiz]
 * @returns {PaqueteJson}
 */
export function leerPaqueteJson(id, raiz = process.cwd()) {
  return JSON.parse(readFileSync(join(raiz, 'concursos', id, 'paquete.json'), 'utf8'));
}
