// JavaScript plano: lo importa `astro.config.mjs`, que se carga antes de que exista Vite.
import { z } from 'astro/zod';

/** @typedef {import('./paquete').PaqueteJson} PaqueteJson */

/** Rutas que solo existen si el paquete declara la capacidad de entrenamiento. */
const RUTAS_DE_ENTRENAMIENTO = ['/entrenar/', '/aprende/'];

const ruta = z.string().startsWith('/', { error: 'debe empezar por "/"' });

const esquemaSitio = z
  .object({
    id: z.string().regex(/^[a-z0-9-]+$/, { error: 'solo minúsculas, números y guiones' }),
    nombre: z.string().min(1),
    nombreCorto: z.string().min(1),
    descripcion: z.string().min(1),
    concursoCorto: z.string().min(1),
    concursoLargo: z.string().min(1),
    revisor: z.string().min(1),
    idioma: z.literal('es-CO'),
    repo: z.object({ owner: z.string().min(1), nombre: z.string().min(1) }),
    urlBase: z.url(),
    base: z
      .string()
      .regex(/^\/[a-z0-9-]+(\/[a-z0-9-]+)*$/, { error: 'debe ser como "/mi-sitio": con "/" al inicio y sin "/" final' }),
    colorTema: z.string().regex(/^#[0-9a-fA-F]{6}$/, { error: 'debe ser un color #rrggbb' }),
  })
  .superRefine((sitio, ctx) => {
    if (!sitio.urlBase.endsWith(sitio.base)) {
      ctx.addIssue({
        code: 'custom',
        path: ['urlBase'],
        message: `"${sitio.urlBase}" no termina en sitio.base "${sitio.base}"`,
      });
    }
  });

/** El contrato de `concursos/<id>/paquete.json`. */
export const esquemaPaqueteJson = z
  .object({
    sitio: esquemaSitio,
    capacidades: z.object({ entrenamiento: z.boolean(), calculoRapido: z.boolean().default(false) }),
    paginas: z.array(z.object({ patron: ruta, archivo: z.string().min(1) })),
    navegacion: z.array(z.object({ texto: z.string().min(1), ruta })),
  })
  .superRefine((json, ctx) => {
    if (json.capacidades.entrenamiento) return;
    if (json.capacidades.calculoRapido) {
      ctx.addIssue({
        code: 'custom',
        path: ['capacidades', 'calculoRapido'],
        message: 'el cálculo rápido es un modo de entrenar: exige capacidades.entrenamiento',
      });
    }
    json.navegacion.forEach(({ ruta }, i) => {
      const prefijo = RUTAS_DE_ENTRENAMIENTO.find((r) => ruta.startsWith(r));
      if (prefijo) {
        ctx.addIssue({
          code: 'custom',
          path: ['navegacion', i, 'ruta'],
          message: `"${ruta}" enlaza a ${prefijo}, pero capacidades.entrenamiento es false`,
        });
      }
    });
  });

/**
 * Valida el contenido de un `paquete.json`. Si no cumple, lanza un error que empieza por `ruta`
 * y nombra cada campo con su camino (`sitio.base: …`).
 * @param {unknown} datos
 * @param {string} ruta
 * @returns {PaqueteJson}
 */
export function validarPaqueteJson(datos, ruta) {
  const resultado = esquemaPaqueteJson.safeParse(datos);
  if (resultado.success) return resultado.data;
  const motivos = resultado.error.issues.map((i) => `  - ${i.path.join('.') || '(raíz)'}: ${i.message}`);
  throw new Error(`${ruta} no cumple el contrato del paquete:\n${motivos.join('\n')}`);
}
