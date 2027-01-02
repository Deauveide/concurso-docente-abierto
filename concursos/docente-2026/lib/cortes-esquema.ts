import { z } from 'astro/zod';

// Estricto a propósito: el archivo solo admite cifras. Un nombre o un documento de una persona lo invalida.
const esquemaLista = z.strictObject({
  /** Número del empleo de 2022 en SIMO. */
  empleo: z.number().int().positive(),
  /** Bogotá, Bolívar, Norte de Santander y Cauca tuvieron una lista por grupo (Anexo de 2022, numeral 7.2). */
  grupo: z.enum(['A', 'B', 'C']).nullable(),
  vacantes: z.number().int().positive(),
  en_lista: z.number().int().positive(),
  /** Puntaje de la última posición de mérito. */
  corte: z.number().min(0).max(100),
  alcanzo_toda: z.boolean(),
});

const esquemaZona = z.discriminatedUnion('estado', [
  z.strictObject({ estado: z.literal('con-lista'), listas: z.array(esquemaLista).min(1) }),
  z.strictObject({ estado: z.literal('no-ofrecio') }),
  z.strictObject({ estado: z.literal('sin-lista'), vacantes: z.number().int().positive() }),
]);

export const esquemaCortes = z.strictObject({
  consultado_en: z.iso.date(),
  fuentes: z.array(z.string()).min(1),
  cargo: z.literal('DOCENTE DE AULA HUMANIDADES Y LENGUA CASTELLANA'),
  entidades: z.array(z.strictObject({ slug: z.string(), no_rural: esquemaZona, rural: esquemaZona })),
});

export type Lista2022 = z.infer<typeof esquemaLista>;
export type Zona2022 = z.infer<typeof esquemaZona>;
export type DatosCortes = z.infer<typeof esquemaCortes>;
export type CorteEntidad = DatosCortes['entidades'][number];
