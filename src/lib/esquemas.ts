import { z } from 'astro/zod';

export const ESTADOS = ['borrador', 'verificado-contra-fuente', 'revisado-por-docente'] as const;
export const ELABORADO_CON = ['ia', 'humano', 'mixto'] as const;
export const COMPONENTES = [
  'lectura-critica',
  'razonamiento-cuantitativo',
  'competencias-blandas',
  'pedagogico',
  'disciplinar',
  'tramite',
  'entrevista',
  'psicotecnica',
] as const;

export const COMPONENTES_PRACTICA = [
  'lectura-critica',
  'razonamiento-cuantitativo',
  'competencias-blandas',
  'pedagogico',
  'disciplinar',
] as const;
export type ComponentePractica = (typeof COMPONENTES_PRACTICA)[number];
export const CONTEXTOS = [
  'rural',
  'urbano',
  'etnico-indigena',
  'etnico-afro',
  'etnico-raizal',
  'etnico-rom',
  'frontera',
  'conflicto-posconflicto',
  'ambiental',
  'migracion',
  'discapacidad-inclusion',
] as const;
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

const camposPieza = {
  titulo: z.string().min(3),
  componente: z.enum(COMPONENTES),
  area: z.string().default('comun'),
  ejes: z.array(z.string()).default([]),
  contextos: z.array(z.enum(CONTEXTOS)).default([]),
  fuentes: z.array(z.string()).min(1),
  estado: z.enum(ESTADOS),
  elaborado_con: z.enum(ELABORADO_CON),
  verificado_en: z.coerce.date().optional(),
  licencia: z.literal('CC-BY-SA-4.0').default('CC-BY-SA-4.0'),
};

export const esquemaLeccion = z.object({
  ...camposPieza,
  resumen: z.string().max(200),
  orden: z.number().int().nonnegative(),
});

export const esquemaFicha = z.object({
  ...camposPieza,
  componente: z.literal('tramite').default('tramite'),
  entidad: z.string(),
  slug: z.string().regex(/^[a-z0-9-]+$/),
  departamento: z.string(),
  tipo_etc: z.enum(TIPOS_ETC),
  acuerdo: z.string(),
  resumen: z.string().max(200),
});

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
export type Contexto = (typeof CONTEXTOS)[number];

const LETRAS = ['a', 'b', 'c', 'd'] as const;

export const esquemaOpcion = z.object({
  id: z.enum(LETRAS),
  texto: z.string().min(1),
  justificacion: z.string().min(20),
});

export const esquemaPregunta = z.object({
  ...camposPieza,
  componente: z.enum(COMPONENTES_PRACTICA),
  caso: z.string().optional(),
  enunciado: z.string().min(10),
  opciones: z.array(esquemaOpcion).min(3).max(4),
  clave: z.enum(LETRAS),
  dificultad: z.union([z.literal(1), z.literal(2), z.literal(3)]),
});

export const esquemaCaso = z.object({
  ...camposPieza,
  componente: z.enum(COMPONENTES_PRACTICA),
  texto: z.string().min(80),
  atribucion: z.string().optional(),
});

export const esquemaTarjeta = z
  .object({
    ...camposPieza,
    componente: z.enum(COMPONENTES_PRACTICA),
    anverso: z.string().min(3),
    reverso: z.string().min(3),
  })
  .omit({ titulo: true });

export type Leccion = z.infer<typeof esquemaLeccion>;
export type Ficha = z.infer<typeof esquemaFicha>;
export type Fuente = z.infer<typeof esquemaFuente>;
export type Pregunta = z.infer<typeof esquemaPregunta>;
export type Caso = z.infer<typeof esquemaCaso>;
export type Tarjeta = z.infer<typeof esquemaTarjeta>;

/**
 * La carpeta de una pregunta, un caso o una tarjeta debe coincidir con su componente. Las disciplinares van en
 * `disciplinar/<area>/` y deben declarar `area`: sin ella el esquema pone "comun" y el banco, que filtra por
 * área, la dejaría fuera sin aviso.
 */
export function validarCarpetaPieza(id: string, p: { componente: string; area?: unknown }): string[] {
  let esperado: string;
  if (p.componente === 'disciplinar') {
    if (typeof p.area !== 'string' || p.area === '' || p.area === 'comun') {
      return [`${id}: una pieza disciplinar debe declarar su área (por ejemplo, area: lengua-castellana)`];
    }
    esperado = `disciplinar/${p.area}/`;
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
