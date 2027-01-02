import type { APIRoute } from 'astro';
import { getCollection } from 'astro:content';
import { AREA_ACTIVA } from '@concurso/entrenamiento';
import { construirBanco } from '@motor/lib/banco';
import { COMPONENTES_PRACTICA, type ComponentePractica } from '@motor/lib/esquemas';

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
  const lecciones = await getCollection('lecciones');

  const banco = construirBanco(componente, AREA_ACTIVA, {
    preguntas,
    casos,
    fuentes,
    lecciones,
  });

  return new Response(JSON.stringify(banco), {
    headers: {
      'Content-Type': 'application/json',
    },
  });
};
