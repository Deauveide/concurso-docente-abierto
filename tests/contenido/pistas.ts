/**
 * Pistas de forma de un banco de preguntas: lo que deja acertar sin saber, como que la correcta
 * sea casi siempre la opción más larga (o la más corta) o que la clave caiga casi siempre en la misma letra.
 */

export interface MedidaPistas {
  preguntas: number;
  /** Fracción de preguntas en que la correcta es estrictamente la opción más larga. */
  proporcionMasLarga: number;
  /** Fracción de preguntas en que la correcta es estrictamente la opción más corta. */
  proporcionMasCorta: number;
  /**
   * Fracción de las preguntas de tres opciones en que la correcta es estrictamente la de largo intermedio:
   * más larga que una y más corta que la otra. Delata la regla «descarta la más larga y la más corta».
   */
  proporcionIntermedia: number;
  /** Media, sobre las preguntas, de largo(correcta) ÷ media de largo(distractores). */
  mediaLargoRelativo: number;
  /** Fracción de preguntas con cada letra como clave. */
  repartoClave: Record<string, number>;
}

type PreguntaMedible = { opciones: readonly { id: string; texto: string }[]; clave: string };

/** El azar puro con 3 opciones da 0,33 en `proporcionMasLarga`, en `proporcionMasCorta` y en `proporcionIntermedia`. */
export const UMBRALES_PISTAS = {
  proporcionMasLarga: 0.4,
  proporcionMasCorta: 0.4,
  proporcionIntermedia: 0.5,
  mediaLargoRelativo: 1.15,
  repartoClaveMax: 0.5,
} as const;

const largo = (texto: string): number => texto.trim().length;

function partes(p: PreguntaMedible): { correcta: number; distractores: number[] } {
  const correcta = p.opciones.find((o) => o.id === p.clave);
  if (!correcta) throw new Error(`la clave «${p.clave}» no es ninguna de las opciones`);
  return {
    correcta: largo(correcta.texto),
    distractores: p.opciones.filter((o) => o.id !== p.clave).map((o) => largo(o.texto)),
  };
}

/** Si la correcta es estrictamente la opción más larga; un empate no cuenta. */
export function correctaEsLaMasLarga(p: PreguntaMedible): boolean {
  const { correcta, distractores } = partes(p);
  return distractores.every((d) => correcta > d);
}

/** Si la correcta es estrictamente la opción más corta; un empate no cuenta. */
export function correctaEsLaMasCorta(p: PreguntaMedible): boolean {
  const { correcta, distractores } = partes(p);
  return distractores.every((d) => correcta < d);
}

/** Si la pregunta tiene tres opciones y la correcta es estrictamente la de largo intermedio; un empate no cuenta. */
export function correctaEsLaIntermedia(p: PreguntaMedible): boolean {
  if (p.opciones.length !== 3) return false;
  const { correcta, distractores } = partes(p);
  const [menor, mayor] = [Math.min(...distractores), Math.max(...distractores)];
  return menor < correcta && correcta < mayor;
}

function largoRelativo(p: PreguntaMedible): number {
  const { correcta, distractores } = partes(p);
  const media = distractores.reduce((s, d) => s + d, 0) / distractores.length;
  return correcta / media;
}

export function medirPistas(preguntas: readonly PreguntaMedible[]): MedidaPistas {
  const n = preguntas.length;
  if (n === 0) {
    return { preguntas: 0, proporcionMasLarga: 0, proporcionMasCorta: 0, proporcionIntermedia: 0, mediaLargoRelativo: 0, repartoClave: {} };
  }
  const deTres = preguntas.filter((p) => p.opciones.length === 3);
  const cuentaClave: Record<string, number> = {};
  for (const p of preguntas) cuentaClave[p.clave] = (cuentaClave[p.clave] ?? 0) + 1;
  return {
    preguntas: n,
    proporcionMasLarga: preguntas.filter(correctaEsLaMasLarga).length / n,
    proporcionMasCorta: preguntas.filter(correctaEsLaMasCorta).length / n,
    proporcionIntermedia: deTres.length === 0 ? 0 : deTres.filter(correctaEsLaIntermedia).length / deTres.length,
    mediaLargoRelativo: preguntas.reduce((s, p) => s + largoRelativo(p), 0) / n,
    repartoClave: Object.fromEntries(Object.entries(cuentaClave).map(([letra, c]) => [letra, c / n])),
  };
}
