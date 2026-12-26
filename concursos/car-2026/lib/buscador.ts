import { clave } from '../../../scripts/opec-car/leer-requisito.mjs';
import { slugCorporacion, type EmpleoIndice, type NbcLeido, type NivelEstudio, type OpcionRequisito } from './opec';

/** Los filtros del buscador. `corporacion` es el slug de `slugCorporacion` (el de `#corporacion=cvc`). */
export interface FiltroEmpleos {
  nivel: string | null;
  corporacion: string | null;
  departamento: string | null;
  vacantesMin: number;
}

export interface NbcIndice {
  clave: string;
  nombre: string;
  /** Las disciplinas que la OPEC nombra para este NBC en algún empleo; vacío si ninguna las restringe. */
  disciplinas: string[];
  /** Cuántos empleos lo nombran en alguna opción leída. */
  empleos: number;
}

/** El índice por NBC: cada NBC que alguna opción leída nombra, con sus disciplinas. Ordenado por empleos y nombre. */
export function nbcDisponibles(empleos: EmpleoIndice[]): NbcIndice[] {
  const indice = new Map<string, { nombre: string; disciplinas: Set<string>; empleos: Set<number> }>();
  for (const e of empleos) {
    for (const o of e.opciones) {
      if (o.lectura.estado !== 'leido') continue;
      for (const n of o.lectura.nbc) {
        let item = indice.get(n.clave);
        if (!item) {
          item = { nombre: n.nombre, disciplinas: new Set(), empleos: new Set() };
          indice.set(n.clave, item);
        }
        for (const d of n.disciplinas) item.disciplinas.add(d);
        item.empleos.add(e.opec);
      }
    }
  }
  return [...indice]
    .map(([k, v]) => ({ clave: k, nombre: v.nombre, disciplinas: [...v.disciplinas].sort(), empleos: v.empleos.size }))
    .sort((a, b) => b.empleos - a.empleos || a.clave.localeCompare(b.clave));
}

/**
 * La clave de la entrada «Bachillerato». No es un NBC, pero 150 empleos solo piden bachillerato y sin ella no se
 * podrían encontrar. Ningún NBC de SIMO usa esta clave.
 */
export const CLAVE_BACHILLERATO = 'BACHILLERATO';

const pideBachillerato = (o: OpcionRequisito) => o.lectura.estado === 'leido' && o.lectura.bachillerato !== null;

/**
 * Lo que el buscador ofrece para elegir: los NBC de `nbcDisponibles` y, si algún empleo lo pide en una opción leída
 * (`lectura.bachillerato`), la entrada «BACHILLERATO». Mismo orden: por empleos y nombre.
 */
export function entradasBusqueda(empleos: EmpleoIndice[]): NbcIndice[] {
  const entradas = nbcDisponibles(empleos);
  const conBachillerato = empleos.filter((e) => e.opciones.some(pideBachillerato)).length;
  if (conBachillerato === 0) return entradas;
  return [...entradas, { clave: CLAVE_BACHILLERATO, nombre: 'BACHILLERATO', disciplinas: [], empleos: conBachillerato }].sort(
    (a, b) => b.empleos - a.empleos || a.clave.localeCompare(b.clave),
  );
}

/**
 * Las rutas de una opción para la clave buscada. Con «BACHILLERATO», la opción que pide bachillerato da una ruta con
 * su forma y sus años, sin disciplinas ni nivel (`otro`); con un NBC, cada NBC leído de la misma clave.
 */
function nbcDeLaOpcion(o: OpcionRequisito, k: string): NbcLeido[] {
  if (o.lectura.estado !== 'leido') return [];
  if (k === CLAVE_BACHILLERATO) {
    const b = o.lectura.bachillerato;
    if (!b) return [];
    return [{ nombre: 'BACHILLERATO', clave: CLAVE_BACHILLERATO, disciplinas: [], nivel: 'otro', forma: b.forma, ...(b.anios === undefined ? {} : { anios: b.anios }) }];
  }
  return o.lectura.nbc.filter((n) => n.clave === k);
}

/** Palabras que no sirven para buscar. */
const VACIAS = new Set(['A', 'AL', 'CON', 'DE', 'DEL', 'E', 'EL', 'EN', 'LA', 'LAS', 'LO', 'LOS', 'O', 'PARA', 'POR', 'U', 'UN', 'UNA', 'Y']);
const LETRAS_RAIZ = 6;

const palabras = (texto: string) => clave(texto).split(/[^A-Z0-9]+/).filter(Boolean);

/**
 * Sugiere NBC para lo que la persona escribe. Cada palabra (pasada por `clave`, sin palabras vacías) se recorta a
 * sus primeras 6 letras y debe ser el inicio de alguna palabra del nombre del NBC o de una de sus disciplinas.
 * Así «Arquitecto» llega a ARQUITECTURA Y AFINES y «Contador» a CONTADURIA PUBLICA. No hay búsqueda difusa,
 * sinónimos ni tablas de títulos: solo sugiere y la persona elige. Van primero los NBC cuyo nombre coincide y luego
 * los que coinciden gracias a una disciplina («ingeniero de sistemas» trae antes INGENIERIA DE SISTEMAS… que la
 * ambiental, que nombra la disciplina SISTEMAS DE GESTION AMBIENTAL); dentro de cada grupo, el orden de `nbcs`.
 */
export function sugerir<T extends { clave: string; nombre: string; disciplinas: string[] }>(texto: string, nbcs: T[], max = 8): T[] {
  const raices = palabras(texto)
    .filter((p) => !VACIAS.has(p))
    .map((p) => p.slice(0, LETRAS_RAIZ));
  if (raices.length === 0) return [];
  const coincide = (suyas: string[]) => raices.every((r) => suyas.some((p) => p.startsWith(r)));
  const porNombre: T[] = [];
  const porDisciplina: T[] = [];
  for (const n of nbcs) {
    const delNombre = palabras(n.nombre);
    if (coincide(delNombre)) porNombre.push(n);
    else if (coincide([...delNombre, ...n.disciplinas.flatMap(palabras)])) porDisciplina.push(n);
  }
  return [...porNombre, ...porDisciplina].slice(0, max);
}

/** Un NBC sin «AFINES», puntuación ni palabras vacías: «ARQUITECTURA Y AFINES» y «ARQUITECTURA» dan lo mismo. */
function raizNbc(claveNbc: string): string {
  return palabras(claveNbc)
    .filter((p) => !VACIAS.has(p) && p !== 'AFINES')
    .join(' ');
}

/**
 * Las otras claves de `nbcs` que nombran el mismo núcleo que `claveNbc` con otra redacción: SIMO usa, por ejemplo,
 * «ARQUITECTURA Y AFINES» y «ARQUITECTURA». Solo une claves que difieren en «Y AFINES», la puntuación o las
 * palabras vacías; MEDICINA y MEDICINA VETERINARIA siguen siendo distintas. La búsqueda sigue siendo por clave
 * exacta: esto sirve para avisar que conviene revisar también la otra.
 */
export function clavesHermanas<T extends { clave: string }>(claveNbc: string, nbcs: T[]): T[] {
  const k = clave(claveNbc);
  const raiz = raizNbc(k);
  return nbcs.filter((n) => n.clave !== k && raizNbc(n.clave) === raiz);
}

function pasaFiltro(e: EmpleoIndice, f: FiltroEmpleos): boolean {
  return (
    (f.nivel === null || e.nivel === f.nivel) &&
    (f.corporacion === null || slugCorporacion(e.corporacion) === f.corporacion) &&
    (f.departamento === null || e.departamentos.includes(f.departamento)) &&
    e.vacantes >= f.vacantesMin
  );
}

/** Una manera de cumplir el requisito con el NBC buscado: un par opción × NBC leído. */
export interface RutaNbc {
  /** La opción del requisito (principal o alternativa, con su índice) que nombra el NBC. */
  opcion: OpcionRequisito;
  /**
   * El NBC tal como lo nombra esa opción: nivel, forma (título, años aprobados o pensum terminado), años y
   * disciplinas, tal cual (vacías = esa ruta no restringe disciplinas).
   */
  nbc: NbcLeido;
  /** Lo que la opción pide además (un posgrado, cursos), literal: para mostrar «Requiere además: …». */
  requisitoAdicional: string | null;
}

/** Un empleo que admite el NBC, una sola vez, con todas sus rutas. */
export interface Coincidencia {
  empleo: EmpleoIndice;
  /**
   * Todas las rutas al NBC, en el orden de SIMO (la principal, luego las alternativas; dentro de una opción, en el
   * orden de sus segmentos). Hay que mostrarlas todas: una ruta puede restringir disciplinas y otra no.
   */
  rutas: RutaNbc[];
}

/**
 * Los empleos que admiten un NBC, entre los que pasan el filtro. Un empleo coincide si alguna de sus opciones quedó
 * `leido` y nombra ese NBC con la misma `clave`, aunque pida además algo (`requisitoAdicional`): nada de
 * coincidencias parciales, por sinónimo o por título. Cada coincidencia trae todas las rutas (opción × NBC leído)
 * que llevan a ese NBC; las opciones `revisar-en-simo` no aportan rutas. Un empleo sin coincidencia que tenga
 * alguna opción `revisar-en-simo` va a `porRevisar`. Las equivalencias no se usan. Con `CLAVE_BACHILLERATO`, coincide
 * la opción leída que pide bachillerato, con las mismas reglas. Con varias claves (las de `clavesHermanas`), coincide
 * cualquiera de ellas y el empleo sale una sola vez.
 */
export function buscarPorNbc(
  empleos: EmpleoIndice[],
  claveNbc: string | string[],
  filtro: FiltroEmpleos,
): { coincidencias: Coincidencia[]; porRevisar: EmpleoIndice[] } {
  const claves = [...new Set([claveNbc].flat().map(clave))];
  const coincidencias: Coincidencia[] = [];
  const porRevisar: EmpleoIndice[] = [];
  for (const e of empleos) {
    if (!pasaFiltro(e, filtro)) continue;
    const rutas: RutaNbc[] = [];
    for (const o of e.opciones) {
      if (o.lectura.estado !== 'leido') continue;
      for (const n of claves.flatMap((k) => nbcDeLaOpcion(o, k))) rutas.push({ opcion: o, nbc: n, requisitoAdicional: o.lectura.requisitoAdicional });
    }
    if (rutas.length > 0) coincidencias.push({ empleo: e, rutas });
    else if (e.opciones.some((o) => o.lectura.estado === 'revisar-en-simo')) porRevisar.push(e);
  }
  return { coincidencias, porRevisar };
}

/** Lo que la persona dice de su título; `null` no filtra. */
export interface MiFormacion {
  nivel: NivelEstudio | null;
  /** Una disciplina del núcleo, tal como la escribe SIMO («ARQUITECTURA»). */
  disciplina: string | null;
}

/**
 * Deja las rutas que admiten la formación: el mismo nivel y, si la ruta restringe disciplinas, la suya. Un empleo
 * que nombra el núcleo pero solo para otra disciplina (o para una carrera técnica) no le sirve y sale de la lista.
 */
export function segunFormacion(coincidencias: Coincidencia[], f: MiFormacion): Coincidencia[] {
  return coincidencias
    .map((c) => ({
      ...c,
      rutas: c.rutas.filter(
        ({ nbc }) =>
          (f.nivel === null || nbc.nivel === f.nivel) &&
          (f.disciplina === null || nbc.disciplinas.length === 0 || nbc.disciplinas.includes(f.disciplina)),
      ),
    }))
    .filter((c) => c.rutas.length > 0);
}

/** Los empleos de una búsqueda, reunidos por corporación. */
export interface LugarEmpleos {
  corporacion: string;
  departamentos: string[];
  municipios: string[];
  empleos: number;
  /** Vacantes abiertas, sin las reservadas. */
  abiertas: number;
  /** Vacantes reservadas para personas con discapacidad. */
  reservadas: number;
}

/** En qué lugares están unos empleos: una fila por corporación, de más a menos vacantes abiertas. */
export function lugaresDe(empleos: EmpleoIndice[]): LugarEmpleos[] {
  const porCorporacion = new Map<string, EmpleoIndice[]>();
  for (const e of empleos) porCorporacion.set(e.corporacion, [...(porCorporacion.get(e.corporacion) ?? []), e]);
  const unicos = (valores: string[]) => [...new Set(valores)].sort((a, b) => a.localeCompare(b, 'es'));
  const suma = (lista: EmpleoIndice[], modalidad: EmpleoIndice['modalidad']) =>
    lista.filter((e) => e.modalidad === modalidad).reduce((s, e) => s + e.vacantes, 0);
  return [...porCorporacion]
    .map(([corporacion, lista]) => ({
      corporacion,
      departamentos: unicos(lista.flatMap((e) => e.departamentos)),
      municipios: unicos(lista.flatMap((e) => e.municipios)),
      empleos: lista.length,
      abiertas: suma(lista, 'abierto'),
      reservadas: suma(lista, 'abierto-discapacidad'),
    }))
    .sort((a, b) => b.abiertas - a.abiertas || a.corporacion.localeCompare(b.corporacion, 'es'));
}

const UMBRAL_DIAS = 30;
const DIA_MS = 86_400_000;

/**
 * Cuántos días lleva la consulta a SIMO (`consultadoEn`, AAAA-MM-DD) el día de `hoy` (su fecha local), y si pasa
 * de 30: la OPEC puede cambiar con modificatorios y conviene confirmarla en SIMO.
 */
export function avisoFrescura(consultadoEn: string, hoy: Date): { dias: number; desactualizado: boolean } {
  const [a, m, d] = consultadoEn.split('-').map(Number) as [number, number, number];
  const dias = Math.round((Date.UTC(hoy.getFullYear(), hoy.getMonth(), hoy.getDate()) - Date.UTC(a, m - 1, d)) / DIA_MS);
  return { dias, desactualizado: dias > UMBRAL_DIAS };
}

/**
 * Dónde consultar una OPEC en SIMO. SIMO no tiene enlace directo a un empleo: es una aplicación Dojo que navega con
 * `transitionToView` y solo lee de la URL el código de verificación de las cuentas, sin hash ni parámetro por empleo
 * (datos verificados de la Task 3, 2026-12-06). Por eso se enlaza la oferta de empleos y la interfaz muestra el
 * número `opec` para escribirlo en el campo «Número OPEC».
 */
export function enlaceSimo(_opec: number): string {
  return 'https://simo.cnsc.gov.co/#ofertaEmpleo';
}
