/** A qué cargos docentes puede postularse un título, según el requisito literal de la OPEC en SIMO. */

export type Via = 'profesional' | 'licenciatura' | 'normalista' | 'tecnologia';

export interface TituloCargo {
  via: Via;
  /** Tal como lo escribe SIMO. */
  texto: string;
  /** El requisito admite cualquier título de esa vía («cualquiera sea su área»). */
  cualquiera: boolean;
}

export interface Cargo {
  id: string;
  nombre: string;
  tipo: 'aula' | 'orientador' | 'directivo';
  /** Numeral de la Res. MEN 3842 de 2022. */
  numeral: string;
  titulos: TituloCargo[];
  /** El texto de SIMO, o null si no requiere experiencia. */
  experiencia: string | null;
}

export interface EntidadCargos {
  slug: string;
  entidad: string;
  departamento: string;
  tipo_etc: 'departamento' | 'municipio' | 'distrito' | 'colegio';
  acuerdo_url: string | null;
  /** Por cargo: vacantes abiertas y vacantes reservadas para personas con discapacidad. */
  cargos: Record<string, [number, number]>;
}

export interface DatosCargos {
  consultado_en: string;
  fuente: string;
  total_abiertas: number;
  total_reservadas: number;
  cargos: Cargo[];
  entidades: EntidadCargos[];
}

/**
 * Cómo coincide el título: el requisito lo `nombra`, admite `cualquiera` de esa vía o tiene uno `parecido`, que no
 * basta: la afinidad no habilita (Anexo Técnico, numeral 4).
 */
export type Coincidencia = 'nombra' | 'cualquiera' | 'parecido';

export interface ResultadoCargo {
  cargo: Cargo;
  coincidencia: Coincidencia;
  /** Las líneas literales del requisito que coinciden. */
  titulos: string[];
}

const VACIAS = new Set(['A', 'AL', 'CON', 'DE', 'DEL', 'E', 'EL', 'EN', 'LA', 'LAS', 'LO', 'LOS', 'O', 'PARA', 'POR', 'U', 'Y']);
/** Lo que la persona escribe sobre el tipo de título, que ya eligió en la lista. */
const TIPO_DE_TITULO = /^(LICENCIAD[OA]|LICENCIATURA|PROFESIONAL|TITULO|PREGRADO)$/;

function palabras(texto: string): string[] {
  return texto
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .toUpperCase()
    .split(/[^A-Z0-9]+/)
    .filter((p) => p !== '' && !VACIAS.has(p));
}

/** El inicio de la palabra, sin la terminación que cambia: «Músico» y MÚSICA, «Comunicador» y COMUNICACIÓN. */
function raiz(palabra: string): string {
  if (palabra.length <= 4) return palabra;
  return palabra.slice(0, Math.min(6, palabra.length - 1));
}

function raicesDe(texto: string): string[] {
  return [...new Set(palabras(texto).filter((p) => !TIPO_DE_TITULO.test(p)).map(raiz))];
}

function aciertos(raices: string[], titulo: string): number {
  // «INGENIERÍAS», sin más, admite todas las ingenierías.
  if (titulo === 'INGENIERÍAS' && raices.includes('INGENI')) return raices.length;
  // El paréntesis «(SOLO, CON OTRA OPCIÓN O CON ÉNFASIS)» no es parte del nombre.
  const suyas = palabras(titulo.replace(/\((SOL|SÓL)[^)]*\)/g, ''));
  return raices.filter((r) => suyas.some((p) => p.startsWith(r))).length;
}

const ORDEN: Record<Coincidencia, number> = { nombra: 0, parecido: 1, cualquiera: 2 };

/** Los cargos para un título y su vía: primero los que lo nombran, luego los parecidos y los que admiten cualquiera. */
export function buscarCargos(cargos: Cargo[], texto: string, via: Via): ResultadoCargo[] {
  const conCarrera = via === 'profesional' || via === 'licenciatura';
  const raices = conCarrera ? raicesDe(texto) : [];
  if (conCarrera && raices.length === 0) return [];
  const resultados: ResultadoCargo[] = [];
  for (const cargo of cargos) {
    const suyos = cargo.titulos.filter((t) => t.via === via);
    const agregar = (coincidencia: Coincidencia, titulos: TituloCargo[]) =>
      resultados.push({ cargo, coincidencia, titulos: titulos.map((t) => t.texto) });
    if (!conCarrera) {
      if (suyos.length > 0) agregar('nombra', suyos);
      continue;
    }
    const conNombre = suyos.filter((t) => !t.cualquiera);
    const completos = conNombre.filter((t) => aciertos(raices, t.texto) === raices.length);
    const parecidos = conNombre.filter((t) => aciertos(raices, t.texto) >= 2);
    const generales = suyos.filter((t) => t.cualquiera);
    if (completos.length > 0) agregar('nombra', completos);
    else if (generales.length > 0) agregar('cualquiera', generales);
    else if (parecidos.length > 0) agregar('parecido', parecidos);
  }
  return resultados.sort((a, b) => ORDEN[a.coincidencia] - ORDEN[b.coincidencia]);
}

export interface Lugar {
  slug: string;
  entidad: string;
  departamento: string;
  tipo_etc: EntidadCargos['tipo_etc'];
  acuerdo_url: string | null;
  abiertas: number;
  reservadas: number;
}

/** Las entidades con vacantes de un cargo, de más a menos abiertas; `departamento` vacío las trae todas. */
export function lugaresDelCargo(entidades: EntidadCargos[], cargo: string, departamento: string): Lugar[] {
  return entidades
    .filter((e) => e.cargos[cargo] !== undefined && (departamento === '' || e.departamento === departamento))
    .map(({ cargos, ...e }) => ({ ...e, abiertas: cargos[cargo]![0], reservadas: cargos[cargo]![1] }))
    .filter((l) => l.abiertas + l.reservadas > 0)
    .sort((a, b) => b.abiertas - a.abiertas || a.entidad.localeCompare(b.entidad, 'es'));
}

export interface Busqueda {
  texto: string;
  via: Via;
  cargo: string | null;
}

export const VIAS: { valor: Via; texto: string }[] = [
  { valor: 'profesional', texto: 'Título profesional universitario (no licenciatura)' },
  { valor: 'licenciatura', texto: 'Licenciatura en educación' },
  { valor: 'normalista', texto: 'Normalista superior' },
  { valor: 'tecnologia', texto: 'Tecnología en educación' },
];

/** La búsqueda en el ancla, para compartirla: `#titulo=comunicación+social&via=profesional`. */
export function escribirAncla(b: Busqueda): string {
  const p = new URLSearchParams({ titulo: b.texto, via: b.via });
  if (b.cargo) p.set('cargo', b.cargo);
  return `#${p}`;
}

export function leerAncla(hash: string): Busqueda | null {
  const p = new URLSearchParams(hash.replace(/^#/, ''));
  if (!p.has('titulo') && !p.has('via')) return null;
  const via = VIAS.find((v) => v.valor === p.get('via'))?.valor ?? 'profesional';
  return { texto: p.get('titulo') ?? '', via, cargo: p.get('cargo') };
}
