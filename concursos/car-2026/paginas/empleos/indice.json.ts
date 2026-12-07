import type { APIRoute } from 'astro';
import { DATOS_OPEC_CAR } from '../../lib/datos-opec';
import { indiceEmpleos } from '../../lib/opec';

/** El índice del buscador: todos los empleos sin propósito ni funciones (`IndiceEmpleos`), bajo el límite del precaché. */
export const GET: APIRoute = () =>
  new Response(JSON.stringify(indiceEmpleos(DATOS_OPEC_CAR)), { headers: { 'Content-Type': 'application/json' } });
