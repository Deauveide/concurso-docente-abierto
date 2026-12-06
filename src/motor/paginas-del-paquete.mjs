// JavaScript plano: lo importa `astro.config.mjs`, que se carga antes de que exista Vite.
import { fileURLToPath } from 'node:url';
import { leerPaqueteJson } from './elegir-paquete.mjs';

/**
 * Integración de Astro que agrega las páginas propias del paquete (`paquete.json.paginas`).
 * Cada `archivo` es relativo a `concursos/<id>/`; Astro resuelve el `entrypoint` desde la raíz del proyecto.
 * @param {string} id
 * @returns {import('astro').AstroIntegration}
 */
export function paginasDelPaquete(id) {
  return {
    name: 'paginas-del-paquete',
    hooks: {
      'astro:config:setup': ({ config, injectRoute }) => {
        const { paginas } = leerPaqueteJson(id, fileURLToPath(config.root));
        for (const { patron, archivo } of paginas) {
          injectRoute({ pattern: patron, entrypoint: `./concursos/${id}/${archivo}` });
        }
      },
    },
  };
}
