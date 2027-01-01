import { z } from 'astro/zod';
import { PAQUETE } from '@concurso/paquete';
import type { PreguntaPublica } from './banco';
import { COMPONENTES_PRACTICA, CONTEXTOS, type ComponentePractica, type Contexto } from './esquemas';
import type { TamanoRonda } from './ronda';

/** La ronda de práctica de un componente o la de «Mis errores»: cada una se guarda aparte. */
export type CualRonda = ComponentePractica | 'errores';

/** Ronda en curso guardada en localStorage para seguir donde iba. No viaja en la copia del progreso. */
export interface RondaGuardada {
  /** También es el `sesion` de sus intentos. */
  id: string;
  semilla: number;
  preguntas: string[];
  /** Pregunta → opción elegida. */
  respuestas: Record<string, string>;
  indice: number;
  tamano: TamanoRonda;
  contexto: Contexto | null;
}

const esquemaRonda = z.object({
  id: z.string().min(1),
  semilla: z.number().int(),
  preguntas: z.array(z.string().min(1)),
  respuestas: z.record(z.string(), z.string().min(1)),
  indice: z.number().int().nonnegative(),
  tamano: z.union([z.number().int().positive(), z.literal('todas')]),
  contexto: z.enum(CONTEXTOS).nullable(),
});

/** Una ronda sin empezar con esas preguntas. */
export function nuevaRonda(
  preguntas: readonly PreguntaPublica[],
  semilla: number,
  tamano: TamanoRonda,
  contexto: Contexto | null
): RondaGuardada {
  return {
    id: `practica-${Date.now()}-${semilla}`,
    semilla,
    preguntas: preguntas.map((p) => p.id),
    respuestas: {},
    indice: 0,
    tamano,
    contexto,
  };
}

export function claveRonda(cual: CualRonda): string {
  return `${PAQUETE.almacen.prefijoClaves}:ronda-${cual}:v1`;
}

/**
 * La ronda guardada, sin las preguntas que `vigente` descarta; el índice baja tantos lugares como
 * descartadas había antes de él. Null si no hay, si quedó vacía, si está dañada o si el almacén está bloqueado.
 */
export function cargarRonda(
  almacen: Pick<Storage, 'getItem'>,
  cual: CualRonda,
  vigente: (id: string, respondida: boolean) => boolean
): RondaGuardada | null {
  try {
    const crudo = almacen.getItem(claveRonda(cual));
    if (crudo === null) return null;
    const res = esquemaRonda.safeParse(JSON.parse(crudo));
    if (!res.success) return null;
    const r = res.data as RondaGuardada;

    const sigue = r.preguntas.map((id) => vigente(id, r.respuestas[id] !== undefined));
    const preguntas = r.preguntas.filter((_, i) => sigue[i]);
    if (preguntas.length === 0) return null;
    const respuestas: Record<string, string> = {};
    for (const id of preguntas) {
      if (r.respuestas[id] !== undefined) respuestas[id] = r.respuestas[id];
    }
    const antes = sigue.slice(0, r.indice).filter(Boolean).length;
    return { ...r, preguntas, respuestas, indice: Math.min(antes, preguntas.length - 1) };
  } catch {
    return null;
  }
}

/** Guarda la ronda. Con el almacén bloqueado o lleno se practica igual; solo no se puede retomar. */
export function guardarRonda(almacen: Pick<Storage, 'setItem'>, cual: CualRonda, ronda: RondaGuardada): void {
  try {
    almacen.setItem(claveRonda(cual), JSON.stringify(ronda));
  } catch {
    // Sin almacenamiento la ronda funciona; solo no sobrevive a una recarga.
  }
}

export function borrarRonda(almacen: Pick<Storage, 'removeItem'>, cual: CualRonda): void {
  try {
    almacen.removeItem(claveRonda(cual));
  } catch {
    // Nada que borrar si el almacén está bloqueado.
  }
}

/** Borra todas las rondas a medias. */
export function borrarRondas(almacen: Pick<Storage, 'removeItem'>): void {
  for (const cual of [...COMPONENTES_PRACTICA, 'errores'] as const) borrarRonda(almacen, cual);
}
