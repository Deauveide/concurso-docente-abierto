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
  url: z.url(),
  copia_archivo: z.string().optional(),
  consultado_en: z.coerce.date(),
  notas: z.string().optional(),
});

export type Leccion = z.infer<typeof esquemaLeccion>;
export type Ficha = z.infer<typeof esquemaFicha>;
export type Fuente = z.infer<typeof esquemaFuente>;

export function validarReglasPieza(datos: { estado: string; verificado_en?: Date }): string[] {
  const errores: string[] = [];
  if (datos.estado !== 'borrador' && !datos.verificado_en) {
    errores.push('Una pieza verificada necesita la fecha verificado_en');
  }
  return errores;
}
