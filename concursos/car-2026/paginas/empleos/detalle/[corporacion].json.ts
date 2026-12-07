import type { APIRoute } from 'astro';
import { DATOS_OPEC_CAR } from '../../../lib/datos-opec';
import { detallesPorCorporacion } from '../../../lib/opec';

const DETALLES = detallesPorCorporacion(DATOS_OPEC_CAR);

/** Un archivo por corporación (su slug, como `cvc`): `Record<opec, DetalleEmpleo>` con propósito y funciones. */
export function getStaticPaths() {
  return [...DETALLES.keys()].map((corporacion) => ({ params: { corporacion } }));
}

export const GET: APIRoute = ({ params }) =>
  new Response(JSON.stringify(DETALLES.get(params.corporacion!) ?? {}), { headers: { 'Content-Type': 'application/json' } });
