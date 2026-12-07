// JavaScript plano: lo importa `astro.config.mjs`, que se carga antes de que exista Vite.
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { validarPaqueteJson } from './esquema-paquete.mjs';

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
 * Lee y valida `concursos/<id>/paquete.json`. Falla, con la ruta del archivo, si no es JSON,
 * si no cumple el contrato o si `sitio.id` no es el nombre de la carpeta.
 * @param {string} id
 * @param {string} [raiz]
 * @returns {PaqueteJson}
 */
export function leerPaqueteJson(id, raiz = process.cwd()) {
  const ruta = `concursos/${id}/paquete.json`;
  let datos;
  try {
    datos = JSON.parse(readFileSync(join(raiz, 'concursos', id, 'paquete.json'), 'utf8'));
  } catch (e) {
    throw new Error(`${ruta} no se pudo leer como JSON: ${e instanceof Error ? e.message : e}`);
  }
  const json = validarPaqueteJson(datos, ruta);
  if (json.sitio.id !== id) {
    throw new Error(`${ruta}: sitio.id es "${json.sitio.id}", pero la carpeta del paquete es "${id}"`);
  }
  return json;
}
