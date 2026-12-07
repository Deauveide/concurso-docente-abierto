// Lee los textos de requisitos de la OPEC de SIMO (estudio y experiencia) sin interpretar más de lo que
// dicen. Reconoce solo las redacciones fijas que genera SIMO; lo que sobra o no encaja se marca
// `revisar-en-simo`, con el motivo, para que la persona lo lea en la fuente.
//
// La forma de lo que devuelve la valida `esquemaDatosOpecCar` (concursos/car-2026/lib/opec.ts).

/**
 * @typedef {'profesional-relacionada' | 'profesional' | 'relacionada' | 'laboral' | 'no-requiere'} TipoExperiencia
 * @typedef {'profesional' | 'tecnologico' | 'tecnico-profesional' | 'bachiller' | 'otro'} NivelTitulo
 * @typedef {{ nombre: string; clave: string; disciplinas: string[] }} NbcLeido
 * @typedef {{ estado: 'leido'; nivelTitulo: NivelTitulo; nbc: NbcLeido[] } | { estado: 'revisar-en-simo'; motivo: string }} LecturaEstudio
 */

/**
 * La forma de comparar textos de SIMO: sin tildes ni diéresis, en mayúsculas, con los espacios colapsados
 * y sin punto final.
 * @param {string} texto
 * @returns {string}
 */
export function clave(texto) {
  return texto
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .toUpperCase()
    .replace(/\s+/g, ' ')
    .trim()
    .replace(/[\s.]+$/, '');
}

/** El nivel tal como lo escribe SIMO en «Título de <NIVEL> en NBC:». @type {Record<string, NivelTitulo>} */
const NIVELES = {
  PROFESIONAL: 'profesional',
  TECNOLOGICA: 'tecnologico',
  'FORMACION TECNICA PROFESIONAL': 'tecnico-profesional',
};

const SEP_NBC = ' ,O, NBC: ';
const SEP_DISCIPLINA = ' Disciplina Académica: ';
/** Si alguno aparece dentro de un nombre de NBC o de disciplina, el texto no es de la forma conocida. */
const AJENOS = ['.', 'NBC:', 'Disciplina Académica', ',O,', ',Y,', 'Título', 'Titulo', 'Aprobación'];

/** @param {string} motivo @returns {LecturaEstudio} */
const revisar = (motivo) => ({ estado: 'revisar-en-simo', motivo });

/** @param {string} s */
const recorte = (s) => (s.length > 120 ? `${s.slice(0, 117)}…` : s);

/** @param {string} s */
const limpio = (s) => !AJENOS.some((a) => s.includes(a)) && s.trim() !== '';

/**
 * Lee el texto de estudio de un requisito. Reconoce solo:
 * - `Título de <NIVEL> en NBC: <nbc>[ Disciplina Académica: <d1> , <d2> …]`, repetido con `,O, NBC:`;
 * - `[Aprobación de <n>(<n>) Años de |Título de ]BACHILLERATO`.
 * Los NBC se separan solo por `,O,` (un NBC puede llevar coma) y las disciplinas por ` , `.
 * Si sobra texto (un posgrado, cursos, otro párrafo) o la redacción es otra, devuelve `revisar-en-simo`.
 * @param {string} texto
 * @returns {LecturaEstudio}
 */
export function leerEstudio(texto) {
  const bloques = texto
    .split(/\n\s*\n/)
    .map((b) => b.replace(/\s+/g, ' ').trim())
    .filter(Boolean);
  if (bloques.length === 0) return revisar('el texto de estudio está vacío');
  if (bloques.length > 1) return revisar(`trae requisitos adicionales: «${recorte(bloques.slice(1).join(' '))}»`);
  const b = /** @type {string} */ (bloques[0]).replace(/\.+$/, '').trim();

  if (/^(Aprobación de [A-Za-zÁÉÍÓÚáéíóúñÑ ]+\(\d+\) Años de |Título de )BACHILLERATO$/.test(b)) {
    return { estado: 'leido', nivelTitulo: 'bachiller', nbc: [] };
  }

  const m = /^Título de ([A-ZÁÉÍÓÚÑ ]+?) en NBC: (.+)$/.exec(b);
  if (!m) return revisar(`redacción fuera del patrón: «${recorte(b)}»`);
  const nivel = /** @type {string} */ (m[1]);
  const nivelTitulo = NIVELES[nivel] ?? 'otro';

  /** @type {NbcLeido[]} */
  const nbc = [];
  for (const parte of /** @type {string} */ (m[2]).split(SEP_NBC)) {
    const [nombre = '', disciplinasTexto, ...resto] = parte.split(SEP_DISCIPLINA);
    const disciplinas = disciplinasTexto === undefined ? [] : disciplinasTexto.split(' , ').map((d) => d.trim());
    if (resto.length > 0 || !limpio(nombre) || !disciplinas.every(limpio)) {
      return revisar(`redacción fuera del patrón: «${recorte(parte)}»`);
    }
    nbc.push({ nombre: nombre.trim(), clave: clave(nombre), disciplinas });
  }
  return { estado: 'leido', nivelTitulo, nbc };
}

/** @type {Record<string, TipoExperiencia>} */
const TIPOS = {
  'PROFESIONAL RELACIONADA': 'profesional-relacionada',
  PROFESIONAL: 'profesional',
  RELACIONADA: 'relacionada',
  LABORAL: 'laboral',
};

const TRAMO = /^[A-Za-zÁÉÍÓÚáéíóúñÑ ]+?\s*\((\d+)\)\s*(meses|años) de EXPERIENCIA (PROFESIONAL RELACIONADA|PROFESIONAL|RELACIONADA|LABORAL)$/;

/**
 * Lee los meses (el número entre paréntesis; los años se pasan a meses) y el tipo de experiencia.
 * `NO REQUIERE EXPERIENCIA` → `{ meses: 0, tipo: 'no-requiere' }`.
 * Con dos tramos unidos por `O`: los meses si son iguales, y el tipo solo si también lo es (el Anexo no dice
 * cuál fija la tabla). Con `Y`, o con un texto que no entiende, no fija nada.
 * @param {string} texto
 * @returns {{ meses: number | null; tipo: TipoExperiencia | null }}
 */
export function leerExperiencia(texto) {
  const nada = { meses: null, tipo: null };
  const plano = texto.replace(/<br\s*\/?>/gi, ' ');
  if (/<b>\s*Y\s*<\/b>/i.test(plano)) return nada;
  const tramos = plano
    .split(/,\s*<b>\s*O\s*<\/b>\s*,/i)
    .map((t) => t.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim().replace(/\.+$/, ''));
  if (tramos.length === 1 && clave(/** @type {string} */ (tramos[0])) === 'NO REQUIERE EXPERIENCIA') return { meses: 0, tipo: 'no-requiere' };

  const leidos = [];
  for (const t of tramos) {
    const m = TRAMO.exec(t);
    if (!m) return nada;
    const n = Number(m[1]);
    leidos.push({ meses: m[2] === 'años' ? n * 12 : n, tipo: /** @type {TipoExperiencia} */ (TIPOS[/** @type {string} */ (m[3])]) });
  }
  const meses = new Set(leidos.map((l) => l.meses));
  const tipos = new Set(leidos.map((l) => l.tipo));
  if (meses.size !== 1) return nada;
  return { meses: /** @type {number} */ (leidos[0]?.meses), tipo: tipos.size === 1 ? /** @type {TipoExperiencia} */ (leidos[0]?.tipo) : null };
}

/**
 * Quita el HTML que SIMO mete en los textos (`<br/>`, `<b>`) y colapsa los espacios.
 * @param {string} texto
 * @returns {string}
 */
export function textoPlano(texto) {
  return texto
    .replace(/<br\s*\/?>/gi, ' ')
    .replace(/<[^>]+>/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}
