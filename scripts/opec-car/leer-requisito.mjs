// Lee los textos de requisitos de la OPEC de SIMO (estudio y experiencia) sin interpretar más de lo que
// dicen. Reconoce solo las redacciones fijas que genera SIMO; los párrafos que se suman (un posgrado, cursos)
// se devuelven literales, y lo que no encaja o admite dos lecturas se marca `revisar-en-simo`, con el motivo,
// para que la persona lo lea en la fuente.
//
// La forma de lo que devuelve la valida `esquemaDatosOpecCar` (concursos/car-2026/lib/opec.ts).

/**
 * @typedef {'profesional-relacionada' | 'profesional' | 'relacionada' | 'laboral' | 'no-requiere'} TipoExperiencia
 * @typedef {'profesional' | 'tecnologico' | 'tecnico-profesional' | 'otro'} NivelEstudio
 * @typedef {'titulo' | 'aprobacion-anios' | 'terminacion-pensum'} FormaEstudio
 * @typedef {{ nombre: string; clave: string; disciplinas: string[]; nivel: NivelEstudio; forma: FormaEstudio; anios?: number }} NbcLeido
 *   Un NBC que admite la opción, con el nivel y la forma de su segmento: `titulo` («Título de <NIVEL> en NBC:»),
 *   `aprobacion-anios` («Aprobación de N Años de <NIVEL> en NBC:», con `anios`) o `terminacion-pensum`
 *   («Terminación y aprobación del pensum académico de educación superior de <NIVEL> en NBC:»).
 * @typedef {{ forma: 'titulo' | 'aprobacion-anios'; anios?: number }} BachilleratoLeido
 * @typedef {{ estado: 'leido'; bachillerato: BachilleratoLeido | null; nbc: NbcLeido[]; requisitoAdicional: string | null } | { estado: 'revisar-en-simo'; motivo: string }} LecturaEstudio
 *   Leída, la opción pide o el bachillerato (y `nbc` vacío) o alguno de los NBC de `nbc` (y `bachillerato` nulo).
 *   `requisitoAdicional` es el texto literal de los párrafos que siguen (un posgrado, cursos), sin interpretar.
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

/** El nivel tal como lo escribe SIMO en «… de <NIVEL> en NBC:». @type {Record<string, NivelEstudio>} */
const NIVELES = {
  PROFESIONAL: 'profesional',
  TECNOLOGICA: 'tecnologico',
  'FORMACION TECNICA PROFESIONAL': 'tecnico-profesional',
};

const NIVEL = '([A-ZÁÉÍÓÚÑ ]+?)';
const ANIOS = 'Aprobación de [A-Za-zÁÉÍÓÚáéíóúñÑ ]+?\\s*\\((\\d+)\\) Años de';
/** Los segmentos que abren un grupo de NBC; los que siguen con «NBC:» heredan su nivel y su forma. */
const SEGMENTOS = /** @type {const} */ ([
  { forma: 'titulo', re: new RegExp(`^Título de ${NIVEL} en NBC: (.+)$`), anios: false },
  { forma: 'aprobacion-anios', re: new RegExp(`^${ANIOS} ${NIVEL} en NBC: (.+)$`), anios: true },
  { forma: 'terminacion-pensum', re: new RegExp(`^Terminación y aprobación del pensum académico de educación superior de ${NIVEL} en NBC: (.+)$`), anios: false },
]);
const BACHILLERATO = new RegExp(`^(?:${ANIOS}|Título de) BACHILLERATO$`);
/** Las alternativas se separan solo por «,O,» seguido del inicio de un segmento (un NBC puede llevar coma). */
const SEP_SEGMENTO = / ,O, (?=NBC: |Título de |Aprobación de |Terminación y aprobación )/;
const SEP_DISCIPLINA = ' Disciplina Académica: ';
/** Si alguno aparece dentro de un nombre de NBC o de disciplina, el texto no es de la forma conocida. */
const AJENOS = ['.', 'NBC:', 'Disciplina Académica', ',O,', ',Y,', 'Título', 'Titulo', 'Aprobación', 'Terminación'];

/** @param {string} motivo @returns {LecturaEstudio} */
const revisar = (motivo) => ({ estado: 'revisar-en-simo', motivo });

/** @param {string} s */
const recorte = (s) => (s.length > 120 ? `${s.slice(0, 117)}…` : s);

/** @param {string} s */
const limpio = (s) => !AJENOS.some((a) => s.includes(a)) && s.trim() !== '';

/**
 * Lee el texto de estudio de un requisito. El primer párrafo debe ser uno de estos, y nada más:
 * - `[Aprobación de <n>(<n>) Años de |Título de ]BACHILLERATO`;
 * - segmentos unidos por `,O,`, cada uno `Título de <NIVEL> en NBC: …`, `Aprobación de <n>(<n>) Años de <NIVEL>
 *   en NBC: …`, `Terminación y aprobación del pensum académico de educación superior de <NIVEL> en NBC: …` o, para
 *   seguir el anterior con su mismo nivel y forma, `NBC: …`; tras `NBC:` va el nombre y, si los hay,
 *   ` Disciplina Académica: d1 , d2 …`.
 * Los párrafos siguientes (un posgrado, cursos) se devuelven literales en `requisitoAdicional`: son requisitos
 * que se suman y no se interpretan. Un `,Y,`, un párrafo extra que empieza por «O» o «Y» (otra lectura
 * posible) o cualquier otra redacción devuelve `revisar-en-simo` con el motivo.
 * @param {string} texto
 * @returns {LecturaEstudio}
 */
export function leerEstudio(texto) {
  const bloques = texto
    .split(/\n\s*\n/)
    .map((b) => b.replace(/\s+/g, ' ').trim())
    .filter(Boolean);
  if (bloques.length === 0) return revisar('el texto de estudio está vacío');
  const extra = bloques.slice(1);
  if (extra.some((x) => /^,?\s*[OY]\s*[,\s]/.test(x))) {
    return revisar(`un párrafo adicional empieza por «O» o «Y»: «${recorte(extra.join(' '))}»`);
  }
  const requisitoAdicional = extra.length > 0 ? extra.join('\n\n') : null;
  const b = /** @type {string} */ (bloques[0]).replace(/\.+$/, '').trim();

  const bach = BACHILLERATO.exec(b);
  if (bach) {
    return { estado: 'leido', bachillerato: bach[1] ? { forma: 'aprobacion-anios', anios: Number(bach[1]) } : { forma: 'titulo' }, nbc: [], requisitoAdicional };
  }

  /** @type {NbcLeido[]} */
  const nbc = [];
  /** @type {{ nivel: NivelEstudio; forma: FormaEstudio; anios?: number } | null} */
  let grupo = null;
  for (const segmento of b.split(SEP_SEGMENTO)) {
    let cuerpo;
    const abre = SEGMENTOS.map((s) => ({ s, m: s.re.exec(segmento) })).find((x) => x.m);
    if (abre?.m) {
      const anios = abre.s.anios ? Number(abre.m[1]) : undefined;
      const nivel = /** @type {string} */ (abre.m[abre.s.anios ? 2 : 1]);
      grupo = { nivel: NIVELES[nivel] ?? 'otro', forma: abre.s.forma, ...(anios === undefined ? {} : { anios }) };
      cuerpo = /** @type {string} */ (abre.m[abre.s.anios ? 3 : 2]);
    } else if (grupo && segmento.startsWith('NBC: ')) {
      cuerpo = segmento.slice('NBC: '.length);
    } else {
      return revisar(`redacción fuera del patrón: «${recorte(segmento)}»`);
    }
    const [nombre = '', disciplinasTexto, ...resto] = cuerpo.split(SEP_DISCIPLINA);
    const disciplinas = disciplinasTexto === undefined ? [] : disciplinasTexto.split(' , ').map((d) => d.trim());
    if (resto.length > 0 || !limpio(nombre) || !disciplinas.every(limpio)) {
      return revisar(`redacción fuera del patrón: «${recorte(segmento)}»`);
    }
    nbc.push({ nombre: nombre.trim(), clave: clave(nombre), disciplinas, ...grupo });
  }
  return { estado: 'leido', bachillerato: null, nbc, requisitoAdicional };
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
