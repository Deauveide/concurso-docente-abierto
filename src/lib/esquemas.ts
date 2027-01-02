import { z } from 'astro/zod';
import { PAQUETE } from '@concurso/paquete';
import type { Paquete } from '../motor/paquete';

export const ESTADOS = ['borrador', 'verificado-contra-fuente', 'revisado-por-docente'] as const;
export const ELABORADO_CON = ['ia', 'humano', 'mixto'] as const;

/** Las ids de una lista `{ id, nombre }`, como tupla con sus literales. */
type Ids<T extends readonly { id: string }[]> = { readonly [K in keyof T]: T[K] extends { id: infer I } ? I : never };
function idsDe<const T extends readonly { id: string }[]>(xs: T): Ids<T> {
  return xs.map((x) => x.id) as unknown as Ids<T>;
}

/** Los componentes de práctica (pregunta, caso, tarjeta) y los contextos los declara el paquete del concurso. */
export const COMPONENTES_PRACTICA = idsDe(PAQUETE.componentes);
export type ComponentePractica = (typeof PAQUETE.componentes)[number]['id'];
export const COMPONENTES = [...COMPONENTES_PRACTICA, ...PAQUETE.otrosComponentes] as const;
/** Los componentes `porArea` del paquete: sus piezas declaran área y el banco y los nombres van por área. */
export const COMPONENTES_POR_AREA: readonly string[] = (PAQUETE.componentes as Paquete['componentes'])
  .filter((c) => c.porArea)
  .map((c) => c.id);
export const CONTEXTOS = idsDe(PAQUETE.contextos);
export const TIPOS_FUENTE = [
  'ley',
  'decreto',
  'resolucion',
  'acuerdo',
  'anexo',
  'guia',
  'lineamiento',
  'estandar',
  'dba',
  'articulo',
  'sitio-oficial',
  'datos-abiertos',
] as const;
export const TIPOS_ETC = ['departamento', 'municipio', 'distrito'] as const;

export const esquemaFuente = z.object({
  titulo: z.string(),
  tipo: z.enum(TIPOS_FUENTE),
  emisor: z.string(),
  numero: z.string().optional(),
  anio: z.number().int(),
  // Se pinta como href y los aportes llegan por PR: solo http o https, nunca javascript: ni data:.
  url: z.url({ protocol: /^https?$/ }),
  copia_archivo: z.string().optional(),
  consultado_en: z.coerce.date(),
  notas: z.string().optional(),
});

export type Estado = (typeof ESTADOS)[number];
export type ElaboradoCon = (typeof ELABORADO_CON)[number];
export type Contexto = (typeof PAQUETE.contextos)[number]['id'];

const LETRAS = ['a', 'b', 'c', 'd'] as const;

export const esquemaOpcion = z.object({
  id: z.enum(LETRAS),
  texto: z.string().min(1),
  justificacion: z.string().min(20),
});

/**
 * Qué opción elegiría quien no sabe y usa un truco: la que suena más amable o la que suena más precisa.
 * Lo declara quien escribe la pregunta, para medir que el truco no acierte; no llega al navegador.
 */
const esquemaAtajos = z.strictObject({
  amable: z.enum(LETRAS).optional(),
  precisa: z.enum(LETRAS).optional(),
});

type DeclaracionPaquete = Pick<Paquete, 'componentes' | 'otrosComponentes' | 'contextos' | 'areas'>;

/**
 * Una lista de ids como enum de Zod. Si el paquete no declara ninguna, no cabe ningún valor: se dice
 * de forma explícita en vez de usar un `z.enum([])`, cuyo mensaje sale vacío.
 */
function enumDe<T extends string>(ids: readonly T[], que: string): z.ZodType<T> {
  if (ids.length === 0) return z.never({ error: `El paquete no declara ${que}` }) as unknown as z.ZodType<T>;
  return z.enum(ids as readonly [T, ...T[]]) as unknown as z.ZodType<T>;
}

/**
 * Los esquemas de las piezas de contenido, con `componente` y `contextos` restringidos a los del paquete.
 * Una pregunta, un caso o una tarjeta de un componente `porArea` debe declarar un área del paquete: sin ella
 * el esquema pondría "comun" y el banco, que filtra por área, la dejaría fuera sin aviso.
 */
export function crearEsquemas<const P extends DeclaracionPaquete>(p: P) {
  type Practica = P['componentes'][number]['id'];
  type Otro = P['otrosComponentes'][number];
  type Ctx = P['contextos'][number]['id'];
  const idsPractica: Practica[] = p.componentes.map((c) => c.id);
  const practica = enumDe(idsPractica, 'componentes');
  const todos = enumDe<Practica | Otro>([...idsPractica, ...p.otrosComponentes], 'componentes');
  const contexto = enumDe<Ctx>(p.contextos.map((c) => c.id), 'contextos');
  const porArea = new Set<string>(p.componentes.filter((c) => c.porArea).map((c) => c.id));
  const areas = Object.keys(p.areas);

  function exigirArea(pieza: { componente: string; area: string }, ctx: z.RefinementCtx) {
    if (porArea.has(pieza.componente) && !areas.includes(pieza.area)) {
      ctx.addIssue({
        code: 'custom',
        path: ['area'],
        message: `Una pieza de "${pieza.componente}" debe declarar su área: una de ${areas.join(', ') || '(el paquete no declara áreas)'}`,
      });
    }
  }

  const camposPieza = {
    titulo: z.string().min(3),
    componente: todos,
    area: z.string().default('comun'),
    ejes: z.array(z.string()).default([]),
    contextos: z.array(contexto).default([]),
    fuentes: z.array(z.string()).min(1),
    estado: z.enum(ESTADOS),
    elaborado_con: z.enum(ELABORADO_CON),
    verificado_en: z.coerce.date().optional(),
    licencia: z.literal('CC-BY-SA-4.0').default('CC-BY-SA-4.0'),
  };
  /** Id de la lección que explica la pieza, como `aprende/<componente>/<slug>`. */
  const leccion = z.string().optional();

  const esquemaLeccion = z.object({
    ...camposPieza,
    resumen: z.string().max(200),
    orden: z.number().int().nonnegative(),
  });

  const esquemaFicha = z.object({
    ...camposPieza,
    componente: z.literal('tramite').default('tramite'),
    entidad: z.string(),
    slug: z.string().regex(/^[a-z0-9-]+$/),
    departamento: z.string(),
    tipo_etc: z.enum(TIPOS_ETC),
    acuerdo: z.string(),
    resumen: z.string().max(200),
  });

  const esquemaPregunta = z.object({
    ...camposPieza,
    componente: practica,
    caso: z.string().optional(),
    enunciado: z.string().min(10),
    opciones: z.array(esquemaOpcion).min(3).max(4),
    clave: z.enum(LETRAS),
    dificultad: z.union([z.literal(1), z.literal(2), z.literal(3)]),
    leccion,
    atajos: esquemaAtajos.optional(),
  }).superRefine(exigirArea);

  const esquemaCaso = z.object({
    ...camposPieza,
    componente: practica,
    texto: z.string().min(80),
    atribucion: z.string().optional(),
  }).superRefine(exigirArea);

  const esquemaTarjeta = z
    .object({
      ...camposPieza,
      componente: practica,
      anverso: z.string().min(3),
      reverso: z.string().min(3),
      leccion,
    })
    .omit({ titulo: true })
    .superRefine(exigirArea);

  return { esquemaLeccion, esquemaFicha, esquemaPregunta, esquemaCaso, esquemaTarjeta };
}

export const { esquemaLeccion, esquemaFicha, esquemaPregunta, esquemaCaso, esquemaTarjeta } = crearEsquemas(PAQUETE);

export type Leccion = z.infer<typeof esquemaLeccion>;
export type Ficha = z.infer<typeof esquemaFicha>;
export type Fuente = z.infer<typeof esquemaFuente>;
export type Pregunta = z.infer<typeof esquemaPregunta>;
export type Caso = z.infer<typeof esquemaCaso>;
export type Tarjeta = z.infer<typeof esquemaTarjeta>;

/**
 * La carpeta de una pregunta, un caso o una tarjeta debe coincidir con su componente. Las de un componente
 * `porArea` van en `<componente>/<area>/` y deben declarar `area`: sin ella el esquema pone "comun" y el banco,
 * que filtra por área, la dejaría fuera sin aviso.
 */
export function validarCarpetaPieza(
  id: string,
  p: { componente: string; area?: unknown },
  porArea: readonly string[] = COMPONENTES_POR_AREA
): string[] {
  let esperado: string;
  if (porArea.includes(p.componente)) {
    if (typeof p.area !== 'string' || p.area === '' || p.area === 'comun') {
      return [`${id}: una pieza de "${p.componente}" debe declarar su área (area: <id del área>)`];
    }
    esperado = `${p.componente}/${p.area}/`;
  } else {
    esperado = `${p.componente}/`;
  }
  return id.startsWith(esperado) ? [] : [`${id} no está en la carpeta esperada "${esperado}"`];
}

export function validarReglasPieza(datos: { estado: string; verificado_en?: Date }): string[] {
  const errores: string[] = [];
  if (datos.estado !== 'borrador' && !datos.verificado_en) {
    errores.push('Una pieza verificada necesita la fecha verificado_en');
  }
  return errores;
}

export function validarReglasPregunta(p: {
  opciones: readonly { id: string; texto: string; justificacion: string }[];
  clave: string;
}): string[] {
  const errores: string[] = [];
  const ids = p.opciones.map((o) => o.id);
  if (!ids.includes(p.clave as any)) {
    errores.push(`La clave "${p.clave}" no está entre las opciones`);
  }
  const repetidos = ids.filter((id, index) => ids.indexOf(id) !== index);
  if (repetidos.length > 0) {
    const unicos = [...new Set(repetidos)];
    errores.push(`Ids de opción repetidos: ${unicos.join(', ')}`);
  }
  const patronRemision = /\b(opci[oó]n|literal)\s+[a-d]\b|(todas|ninguna) de las anteriores/i;
  for (const o of p.opciones) {
    if (patronRemision.test(o.texto) || patronRemision.test(o.justificacion)) {
      errores.push(`La opción ${o.id} remite a otras opciones por su letra o como «las anteriores»`);
    }
  }
  return errores;
}
