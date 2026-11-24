import type { APIRoute } from 'astro';
import { getCollection } from 'astro:content';
import { AREA_ACTIVA } from '../../../config/entrenamiento';
import { construirBanco } from '../../../lib/banco';
import { COMPONENTES_PRACTICA, type ComponentePractica } from '../../../lib/esquemas';

export async function getStaticPaths() {
  return COMPONENTES_PRACTICA.map((componente) => ({
    params: { componente },
  }));
}

export const GET: APIRoute = async ({ params }) => {
  const componente = params.componente as ComponentePractica;
  const preguntas = await getCollection('preguntas');
  const casos = await getCollection('casos');
  const fuentes = await getCollection('fuentes');

  const banco = construirBanco(componente, AREA_ACTIVA, {
    preguntas,
    casos,
    fuentes,
  });

  return new Response(JSON.stringify(banco), {
    headers: {
      'Content-Type': 'application/json',
    },
  });
};
