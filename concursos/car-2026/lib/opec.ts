import { z } from 'astro/zod';
import { clave } from '../../../scripts/opec-car/leer-requisito.mjs';

/** Los datos de la OPEC CAR en modalidad abierta, tal como los escribe `scripts/opec-car/generar.mjs` desde SIMO. */

export type TipoExperiencia = 'profesional-relacionada' | 'profesional' | 'relacionada' | 'laboral' | 'no-requiere';

export type NivelEstudio = 'profesional' | 'tecnologico' | 'tecnico-profesional' | 'otro';
/** «Título de …», «Aprobación de N Años de …» o «Terminación y aprobación del pensum académico … de …». */
export type FormaEstudio = 'titulo' | 'aprobacion-anios' | 'terminacion-pensum';

/** Un NBC que admite la opción, con el nivel y la forma de su segmento en SIMO; `anios` solo con `aprobacion-anios`. */
export interface NbcLeido {
  nombre: string;
  clave: string;
  disciplinas: string[];
  nivel: NivelEstudio;
  forma: FormaEstudio;
  anios?: number;
}

/**
 * Lo que `leerEstudio` (scripts/opec-car/leer-requisito.mjs) entiende del texto de estudio. Leída, la opción pide o el
 * bachillerato (con `nbc` vacío) o alguno de los NBC de `nbc` (con `bachillerato` nulo); `requisitoAdicional` es el
 * texto literal de lo que se suma (un posgrado, cursos), sin interpretar.
 */
export type LecturaEstudio =
  | { estado: 'leido'; bachillerato: { forma: 'titulo' | 'aprobacion-anios'; anios?: number } | null; nbc: NbcLeido[]; requisitoAdicional: string | null }
  | { estado: 'revisar-en-simo'; motivo: string };

/** Una manera de cumplir el requisito mínimo: el principal (`indice` 0) o una alternativa (`indice` desde 1, en el orden de SIMO). */
export interface OpcionRequisito {
  origen: 'principal' | 'alternativa';
  indice: number;
  estudio: string;
  experiencia: string;
  otros: string | null;
  lectura: LecturaEstudio;
  experienciaMeses: number | null;
  tipoExperiencia: TipoExperiencia | null;
}

export interface EmpleoIndice {
  opec: number;
  corporacion: string;
  departamentos: string[];
  municipios: string[];
  denominacion: string;
  codigo: string;
  grado: string;
  nivel: string;
  vacantes: number;
  modalidad: 'abierto' | 'abierto-discapacidad';
  opciones: OpcionRequisito[];
  /** Tal como vienen de SIMO: se muestran, no se usan para buscar. */
  equivalencias: string[];
}

/** `ejes` no se incluye: los ejes temáticos no se publican (datos verificados de la Task 3, 2026-12-06). */
export interface DetalleEmpleo {
  proposito: string;
  funciones: string[];
  ejes?: string[];
}

/** Lo que identifica a un empleo cuando se pinta sin el índice del buscador. */
export type IdentidadEmpleo = Pick<
  EmpleoIndice,
  'corporacion' | 'municipios' | 'denominacion' | 'codigo' | 'grado' | 'nivel' | 'vacantes' | 'modalidad'
>;

/** Un empleo en `/empleos/detalle/<slug>.json`. */
export type DetallePublicado = DetalleEmpleo & IdentidadEmpleo;

export interface DatosOpecCar {
  consultado_en: string;
  fuente: 'simo-opec-car-2026';
  api: string;
  convocatorias: { id: number; corporacion: string; modalidad: EmpleoIndice['modalidad'] }[];
  empleos: (EmpleoIndice & DetalleEmpleo)[];
}

const texto = z.string().min(1);
const modalidad = z.enum(['abierto', 'abierto-discapacidad']);
const tipoExperiencia = z.enum(['profesional-relacionada', 'profesional', 'relacionada', 'laboral', 'no-requiere']);

const lecturaEstudio = z.discriminatedUnion('estado', [
  z.strictObject({
    estado: z.literal('leido'),
    bachillerato: z.strictObject({ forma: z.enum(['titulo', 'aprobacion-anios']), anios: z.int().positive().optional() }).nullable(),
    nbc: z.array(
      z.strictObject({
        nombre: texto,
        clave: texto,
        disciplinas: z.array(texto),
        nivel: z.enum(['profesional', 'tecnologico', 'tecnico-profesional', 'otro']),
        forma: z.enum(['titulo', 'aprobacion-anios', 'terminacion-pensum']),
        anios: z.int().positive().optional(),
      }),
    ),
    requisitoAdicional: texto.nullable(),
  }),
  z.strictObject({ estado: z.literal('revisar-en-simo'), motivo: texto }),
]);

const opcionRequisito = z.strictObject({
  origen: z.enum(['principal', 'alternativa']),
  indice: z.int().nonnegative(),
  estudio: texto,
  experiencia: texto,
  otros: texto.nullable(),
  lectura: lecturaEstudio,
  experienciaMeses: z.int().nonnegative().nullable(),
  tipoExperiencia: tipoExperiencia.nullable(),
});

const empleo = z.strictObject({
  opec: z.int().positive(),
  corporacion: texto,
  departamentos: z.array(texto),
  municipios: z.array(texto),
  denominacion: texto,
  codigo: texto,
  grado: texto,
  nivel: texto,
  vacantes: z.int().positive(),
  modalidad,
  opciones: z.array(opcionRequisito).min(1),
  equivalencias: z.array(texto),
  proposito: z.string(),
  funciones: z.array(texto),
  ejes: z.array(texto).optional(),
});

export const esquemaDatosOpecCar = z.strictObject({
  consultado_en: z.iso.date(),
  fuente: z.literal('simo-opec-car-2026'),
  api: z.url(),
  convocatorias: z.array(z.strictObject({ id: z.int().positive(), corporacion: texto, modalidad })),
  empleos: z.array(empleo),
});

// Comprobación en compilación: el esquema y los tipos describen lo mismo.
type Igual<A, B> = [A] extends [B] ? ([B] extends [A] ? true : false) : false;
const _mismaForma: Igual<z.infer<typeof esquemaDatosOpecCar>, DatosOpecCar> = true;
void _mismaForma;

/**
 * La sigla de cada corporación, la misma de su acuerdo en `contenido/fuentes/acuerdo-<n>-2026-<sigla>.yaml`,
 * por el nombre de la entidad en SIMO (`convocatoria.entidad.nombre`), comparado con `clave`.
 */
export const SIGLAS_CORPORACION: ReadonlyMap<string, string> = new Map<string, string>([
  ['CORPORACIÓN AUTÓNOMA REGIONAL DE BOYACÁ', 'corpoboyaca'],
  ['CORPORACIÓN AUTÓNOMA REGIONAL DE CALDAS', 'corpocaldas'],
  ['CORPORACIÓN AUTÓNOMA REGIONAL DE CHIVOR', 'corpochivor'],
  ['CORPORACIÓN AUTÓNOMA REGIONAL DE CUNDINAMARCA', 'car'],
  ['CORPORACIÓN AUTÓNOMA REGIONAL DE LA FRONTERA NORORIENTAL', 'corponor'],
  ['CORPORACIÓN AUTÓNOMA REGIONAL DE LA GUAJIRA', 'corpoguajira'],
  ['CORPORACIÓN AUTÓNOMA REGIONAL DE LA ORINOQUÍA', 'corporinoquia'],
  ['CORPORACIÓN AUTÓNOMA REGIONAL DE LAS CUENCAS DE LOS RÍOS NEGRO Y NARE', 'cornare'],
  ['CORPORACIÓN AUTÓNOMA REGIONAL DE LOS VALLES DEL SINÚ Y DEL SAN JORGE', 'cvs'],
  ['CORPORACIÓN AUTÓNOMA REGIONAL DE NARIÑO', 'corponarino'],
  ['CORPORACIÓN AUTÓNOMA REGIONAL DE RISARALDA', 'carder'],
  ['CORPORACIÓN AUTÓNOMA REGIONAL DE SANTANDER', 'cas'],
  ['CORPORACIÓN AUTÓNOMA REGIONAL DE SUCRE', 'carsucre'],
  ['CORPORACIÓN AUTÓNOMA REGIONAL DEL ALTO MAGDALENA', 'cam'],
  ['CORPORACIÓN AUTÓNOMA REGIONAL DEL ATLÁNTICO', 'cra'],
  ['CORPORACIÓN AUTÓNOMA REGIONAL DEL CANAL DEL DIQUE', 'cardique'],
  ['CORPORACIÓN AUTÓNOMA REGIONAL DEL CAUCA', 'crc'],
  ['CORPORACIÓN AUTÓNOMA REGIONAL DEL CENTRO DE ANTIOQUIA', 'corantioquia'],
  ['CORPORACIÓN AUTÓNOMA REGIONAL DEL CESAR', 'corpocesar'],
  ['CORPORACIÓN AUTÓNOMA REGIONAL DEL GUAVIO', 'corpoguavio'],
  ['CORPORACIÓN AUTÓNOMA REGIONAL DEL MAGDALENA-CORPAMAG', 'corpamag'],
  ['CORPORACIÓN AUTÓNOMA REGIONAL DEL QUINDÍO', 'crq'],
  ['CORPORACIÓN AUTÓNOMA REGIONAL DEL RÍO GRANDE DE LA MAGDALENA', 'cormagdalena'],
  ['CORPORACIÓN AUTÓNOMA REGIONAL DEL SUR DE BOLÍVAR', 'csb'],
  ['CORPORACIÓN AUTÓNOMA REGIONAL DEL TOLIMA', 'cortolima'],
  ['CORPORACIÓN AUTÓNOMA REGIONAL DEL VALLE DEL CAUCA', 'cvc'],
  ['CORPORACIÓN AUTÓNOMA REGIONAL PARA EL DESARROLLO SOSTENIBLE DEL CHOCÓ - CODECHOCÓ', 'codechoco'],
  ['CORPORACIÓN AUTÓNOMA REGIONAL PARA LA DEFENSA DE LA MESETA DE BUCARAMANGA-CDMB', 'cdmb'],
  ['CORPORACIÓN PARA EL DESARROLLO SOSTENIBLE DEL ARCHIPIÉLAGO DE SAN ANDRÉS, PROVIDENCIA Y SANTA CATALINA', 'coralina'],
  ['CORPORACIÓN PARA EL DESARROLLO SOSTENIBLE DEL NORTE Y EL ORIENTE AMAZÓNICO', 'cda'],
  ['CORPORACIÓN PARA EL DESARROLLO SOSTENIBLE DEL SUR DE LA AMAZONÍA', 'corpoamazonia'],
  ['CORPORACIÓN PARA EL DESARROLLO SOSTENIBLE DEL URABÁ', 'corpouraba'],
  ['CORPORACIÓN PARA EL DESARROLLO SOSTENIBLE DEL ÁREA DE MANEJO ESPECIAL DE LA MACARENA', 'cormacarena'],
]);

const POR_CLAVE = new Map([...SIGLAS_CORPORACION].map(([nombre, sigla]) => [clave(nombre), sigla]));

/**
 * El identificador de una corporación en la URL (`#corporacion=cvc`): la sigla de su acuerdo. Un nombre que no
 * está en `SIGLAS_CORPORACION` da un slug legible del nombre, sin tildes y con guiones.
 */
export function slugCorporacion(nombre: string): string {
  const k = clave(nombre);
  return (
    POR_CLAVE.get(k) ??
    k
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '')
  );
}

/** Lo que sirve `/empleos/indice.json`: todo lo que el buscador necesita, sin propósito ni funciones. */
export interface IndiceEmpleos {
  consultado_en: string;
  empleos: EmpleoIndice[];
}

/** El índice del buscador: cada empleo sin su detalle (propósito, funciones y ejes), en el orden de los datos. */
export function indiceEmpleos(datos: DatosOpecCar): IndiceEmpleos {
  return {
    consultado_en: datos.consultado_en,
    empleos: datos.empleos.map(({ proposito: _p, funciones: _f, ejes: _e, ...indice }) => indice),
  };
}

/** Lo que sirve `/empleos/donde.json`: las OPEC de cada corporación, por su slug. */
export interface DondeEstan {
  consultado_en: string;
  corporaciones: Record<string, number[]>;
}

export function dondeEstan(datos: DatosOpecCar): DondeEstan {
  const corporaciones: Record<string, number[]> = {};
  for (const e of datos.empleos) (corporaciones[slugCorporacion(e.corporacion)] ??= []).push(e.opec);
  return { consultado_en: datos.consultado_en, corporaciones };
}

export const AVISO_NIVEL =
  'La práctica de este sitio está hecha para el nivel profesional. Los temas comunes te sirven; las competencias de tu nivel no están.';

/** El aviso para los empleos técnicos y asistenciales; `null` en los profesionales. */
export const avisoDeNivel = (nivel: string): string | null => (nivel === 'Profesional' ? null : AVISO_NIVEL);

/**
 * El detalle de cada empleo, partido por corporación: lo que sirve `/empleos/detalle/<slug>.json`, con la OPEC como
 * clave. Cada archivo queda pequeño y la ficha solo baja el de su corporación.
 */
export function detallesPorCorporacion(datos: DatosOpecCar): Map<string, Record<number, DetallePublicado>> {
  const porSlug = new Map<string, Record<number, DetallePublicado>>();
  for (const e of datos.empleos) {
    const slug = slugCorporacion(e.corporacion);
    let detalles = porSlug.get(slug);
    if (!detalles) porSlug.set(slug, (detalles = {}));
    const { corporacion, municipios, denominacion, codigo, grado, nivel, vacantes, modalidad, proposito, funciones, ejes } = e;
    detalles[e.opec] = {
      corporacion,
      municipios,
      denominacion,
      codigo,
      grado,
      nivel,
      vacantes,
      modalidad,
      proposito,
      funciones,
      ...(ejes ? { ejes } : {}),
    };
  }
  return porSlug;
}
