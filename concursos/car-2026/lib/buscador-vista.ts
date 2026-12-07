import { CLAVE_BACHILLERATO, type RutaNbc } from './buscador';
import { slugCorporacion, type EmpleoIndice, type NbcLeido, type NivelEstudio, type OpcionRequisito } from './opec';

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

const anios = (n: number) => `${n} ${n === 1 ? 'año' : 'años'}`;

/**
 * El nivel y la forma de una ruta: «Título profesional», «Aprobación de 2 años de carrera profesional»… La ruta del
 * bachillerato dice «Título de bachillerato» o «Aprobación de 4 años de bachillerato», como SIMO.
 */
export function textoRuta(nbc: NbcLeido): string {
  if (nbc.clave === CLAVE_BACHILLERATO) {
    return nbc.forma === 'aprobacion-anios' ? `Aprobación de ${anios(nbc.anios ?? 0)} de bachillerato` : 'Título de bachillerato';
  }
  switch (nbc.forma) {
    case 'titulo':
      return `Título${NIVEL_TITULO[nbc.nivel]}`;
    case 'aprobacion-anios':
      return `Aprobación de ${anios(nbc.anios ?? 0)} de carrera${NIVEL_CARRERA[nbc.nivel]}`;
    case 'terminacion-pensum':
      return `Terminación y aprobación del pensum de la carrera${NIVEL_CARRERA[nbc.nivel]}`;
  }
}

/**
 * Las disciplinas de una ruta. Vacías quiere decir que esa ruta no las restringe; hay que decirlo, porque otra
 * ruta del mismo empleo puede restringirlas y el aspirante descartaría un empleo al que sí puede aplicar. El
 * bachillerato no tiene disciplinas: `null`.
 */
export function textoDisciplinas(nbc: NbcLeido): string | null {
  if (nbc.clave === CLAVE_BACHILLERATO) return null;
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

type Cupo = Pick<EmpleoIndice, 'modalidad' | 'vacantes'>;
const miles = (n: number) => n.toLocaleString('es-CO');

/**
 * La marca de un empleo cuyas vacantes están reservadas para personas con discapacidad (acuerdos, art. 16: «vacantes
 * reservadas para personas con discapacidad»), o `null` si es abierto sin reserva. Sin ella se leería como abierto a todos.
 */
export function textoReserva(e: Cupo): string | null {
  if (e.modalidad !== 'abierto-discapacidad') return null;
  return e.vacantes === 1 ? 'Vacante reservada para personas con discapacidad' : 'Vacantes reservadas para personas con discapacidad';
}

/** «9 empleos con 16 vacantes (2 reservados para personas con discapacidad).»: el conteo distingue los reservados. */
export function textoConteo(empleos: Cupo[]): string {
  const vacantes = empleos.reduce((s, e) => s + e.vacantes, 0);
  const reservados = empleos.filter((e) => e.modalidad === 'abierto-discapacidad').length;
  const base = `${miles(empleos.length)} ${empleos.length === 1 ? 'empleo' : 'empleos'} con ${miles(vacantes)} ${vacantes === 1 ? 'vacante' : 'vacantes'}`;
  if (reservados === 0) return `${base}.`;
  return `${base} (${miles(reservados)} ${reservados === 1 ? 'reservado' : 'reservados'} para personas con discapacidad).`;
}
