import type { APIRoute } from 'astro';
import { DATOS_OPEC_CAR } from '../../lib/datos-opec';
import { dondeEstan } from '../../lib/opec';

/** En qué corporación está cada OPEC (`DondeEstan`): Mi ruta encuentra un empleo sin bajar el índice del buscador. */
export const GET: APIRoute = () =>
  new Response(JSON.stringify(dondeEstan(DATOS_OPEC_CAR)), { headers: { 'Content-Type': 'application/json' } });
