// JavaScript plano: lo importa `astro.config.mjs`, que se carga antes de que exista Vite.
import { fileURLToPath } from 'node:url';
import { leerPaqueteJson } from './elegir-paquete.mjs';

/** @typedef {import('./paquete').PaqueteJson} PaqueteJson */

/** Las páginas de entrenamiento del motor: patrón público y archivo en `src/motor/paginas/`. */
const PAGINAS_DE_ENTRENAMIENTO = [
  ['/entrenar/', 'entrenar/index.astro'],
  ['/entrenar/practica/', 'entrenar/practica/index.astro'],
  ['/entrenar/practica/[componente]/', 'entrenar/practica/[componente].astro'],
  ['/entrenar/banco/[componente].json', 'entrenar/banco/[componente].json.ts'],
  ['/entrenar/tarjetas.json', 'entrenar/tarjetas.json.ts'],
  ['/entrenar/diagnostico/', 'entrenar/diagnostico.astro'],
  ['/entrenar/simulacro/', 'entrenar/simulacro.astro'],
  ['/entrenar/repaso/', 'entrenar/repaso.astro'],
  ['/entrenar/cuestionario/', 'entrenar/cuestionario.astro'],
  ['/aprende/', 'aprende/index.astro'],
  ['/aprende/[...slug]/', 'aprende/[...slug].astro'],
];

/**
 * Las páginas del motor que le tocan a un paquete según sus capacidades. El `entrypoint` es relativo
 * a la raíz del proyecto, como lo resuelve Astro.
 * @param {PaqueteJson} json
 * @returns {{ patron: string; entrypoint: string }[]}
 */
export function rutasDelMotor(json) {
  if (!json.capacidades.entrenamiento) return [];
  return PAGINAS_DE_ENTRENAMIENTO.map(([patron, archivo]) => ({
    patron,
    entrypoint: `./src/motor/paginas/${archivo}`,
  }));
}

/**
 * Integración de Astro que agrega las páginas del motor que el paquete activa (`paquete.json.capacidades`).
 * @param {string} id
 * @returns {import('astro').AstroIntegration}
 */
export function paginasDelMotor(id) {
  return {
    name: 'paginas-del-motor',
    hooks: {
      'astro:config:setup': ({ config, injectRoute }) => {
        for (const { patron, entrypoint } of rutasDelMotor(leerPaqueteJson(id, fileURLToPath(config.root)))) {
          injectRoute({ pattern: patron, entrypoint });
        }
      },
    },
  };
}
