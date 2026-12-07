import type { RutaNbc } from './buscador';
import { slugCorporacion, type NbcLeido, type NivelEstudio, type OpcionRequisito } from './opec';

/** Lo que el buscador dice de cada ruta, en lenguaje claro. Los textos de SIMO se muestran aparte, literales. */

const NIVEL_TITULO: Record<NivelEstudio, string> = {
  profesional: ' profesional',
  tecnologico: ' tecnológico',
  'tecnico-profesional': ' técnico profesional',
  otro: '',
};

/** «carrera» es femenino: «carrera tecnológica», «carrera técnica profesional». */
const NIVEL_CARRERA: Record<NivelEstudio, string> = {
  profesional: ' profesional',
  tecnologico: ' tecnológica',
  'tecnico-profesional': ' técnica profesional',
  otro: '',
};

/** El nivel y la forma de una ruta: «Título profesional», «Aprobación de 2 años de carrera profesional»… */
export function textoRuta(nbc: NbcLeido): string {
  switch (nbc.forma) {
    case 'titulo':
      return `Título${NIVEL_TITULO[nbc.nivel]}`;
    case 'aprobacion-anios': {
      const anios = nbc.anios ?? 0;
      return `Aprobación de ${anios} ${anios === 1 ? 'año' : 'años'} de carrera${NIVEL_CARRERA[nbc.nivel]}`;
    }
    case 'terminacion-pensum':
      return `Terminación y aprobación del pensum de la carrera${NIVEL_CARRERA[nbc.nivel]}`;
  }
}

/**
 * Las disciplinas de una ruta. Vacías quiere decir que esa ruta no las restringe; hay que decirlo, porque otra
 * ruta del mismo empleo puede restringirlas y el aspirante descartaría un empleo al que sí puede aplicar.
 */
export function textoDisciplinas(nbc: NbcLeido): string {
  return nbc.disciplinas.length > 0 ? `Disciplinas que admite: ${nbc.disciplinas.join(', ')}.` : 'No restringe disciplinas.';
}

/** «requisito principal» o «alternativa N», como en «Coincide por: alternativa 2». */
export function etiquetaOpcion(o: Pick<OpcionRequisito, 'origen' | 'indice'>): string {
  return o.origen === 'principal' ? 'requisito principal' : `alternativa ${o.indice}`;
}

/** Las rutas de una opción del requisito, con lo que esa opción pide además. */
export interface GrupoRutas {
  clave: string;
  etiqueta: string;
  rutas: RutaNbc[];
  requisitoAdicional: string | null;
}

/** Agrupa las rutas por opción (`origen` e `indice`), en el orden de SIMO: dos rutas pueden compartir opción. */
export function agruparRutas(rutas: RutaNbc[]): GrupoRutas[] {
  const grupos: GrupoRutas[] = [];
  for (const r of rutas) {
    const clave = `${r.opcion.origen}-${r.opcion.indice}`;
    const grupo = grupos.find((g) => g.clave === clave);
    if (grupo) grupo.rutas.push(r);
    else grupos.push({ clave, etiqueta: etiquetaOpcion(r.opcion), rutas: [r], requisitoAdicional: r.requisitoAdicional });
  }
  return grupos;
}

/**
 * El nombre de una corporación para la lista de filtros: la sigla y el nombre sin «CORPORACIÓN AUTÓNOMA REGIONAL DE…».
 * Los 33 nombres empiezan igual y, en un celular, la lista cortada no dejaría ver cuál está elegida.
 */
export function etiquetaCorporacion(nombre: string): string {
  const resto = nombre
    .replace(/^CORPORACIÓN (AUTÓNOMA REGIONAL|PARA EL DESARROLLO SOSTENIBLE) /, '')
    .replace(/^(DEL|DE) /, '');
  return `${slugCorporacion(nombre).toUpperCase()} — ${resto}`;
}
