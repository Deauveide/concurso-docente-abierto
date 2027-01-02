import type { APIRoute } from 'astro';
import { getCollection } from 'astro:content';
import { AREA_ACTIVA } from '@concurso/entrenamiento';
import { construirTarjetas } from '@motor/lib/banco';

export const GET: APIRoute = async () => {
  const tarjetas = await getCollection('tarjetas');
  const fuentes = await getCollection('fuentes');
  const lecciones = await getCollection('lecciones');

  const resultado = construirTarjetas(tarjetas, fuentes, lecciones, AREA_ACTIVA);

  return new Response(JSON.stringify(resultado), {
    headers: {
      'Content-Type': 'application/json',
    },
  });
};
