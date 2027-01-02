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

/** Los trucos de quien no sabe: elegir la opción que suena más amable o la que suena más precisa. */
export const TRUCOS = ['amable', 'precisa'] as const;
type Truco = (typeof TRUCOS)[number];

export interface MedidaAtajo {
  /** Las preguntas que dicen qué opción elegiría el truco. */
  declaradas: number;
  aciertos: number;
  proporcion: number;
}

/**
 * Con tres opciones, el azar acierta 0,33. Por encima de `hasta`, el truco sirve; por debajo de `desde`, sirve el
 * contrario: descartar esa opción. Con menos de `minimo` declaradas no se mide.
 */
export const UMBRALES_ATAJOS = { minimo: 15, desde: 0.2, hasta: 0.45 } as const;

/** Cuántas veces acierta cada truco, según la opción que declaró quien escribió cada pregunta. */
export function medirAtajos(
  preguntas: readonly { clave: string; atajos?: Partial<Record<Truco, string>> }[]
): Record<Truco, MedidaAtajo> {
  const medir = (truco: Truco): MedidaAtajo => {
    const declaradas = preguntas.filter((p) => p.atajos?.[truco] !== undefined);
    const aciertos = declaradas.filter((p) => p.atajos![truco] === p.clave).length;
    return {
      declaradas: declaradas.length,
      aciertos,
      proporcion: declaradas.length === 0 ? 0 : aciertos / declaradas.length,
    };
  };
  return { amable: medir('amable'), precisa: medir('precisa') };
}
