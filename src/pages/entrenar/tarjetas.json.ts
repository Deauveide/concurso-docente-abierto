import type { APIRoute } from 'astro';
import { getCollection } from 'astro:content';
import { AREA_ACTIVA } from '../../config/entrenamiento';
import { construirTarjetas } from '../../lib/banco';

export const GET: APIRoute = async () => {
  const tarjetas = await getCollection('tarjetas');
  const fuentes = await getCollection('fuentes');

  const resultado = construirTarjetas(tarjetas, fuentes, AREA_ACTIVA);

  return new Response(JSON.stringify(resultado), {
    headers: {
      'Content-Type': 'application/json',
    },
  });
};
