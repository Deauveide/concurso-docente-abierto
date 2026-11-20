export interface Sitio {
  nombre: string;
  descripcion: string;
  idioma: 'es-CO';
  repo: { owner: string; nombre: string };
  urlBase: string;
}

export const SITIO: Sitio = {
  nombre: 'Concurso Docente Abierto',
  descripcion: 'Preparación gratuita y abierta para el concurso de méritos docente de la CNSC',
  idioma: 'es-CO',
  repo: { owner: 'Deauveide', nombre: 'concurso-docente-abierto' },
  urlBase: 'https://deauveide.github.io/concurso-docente-abierto',
};
