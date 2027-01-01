import { diasEntre } from './fechas';
import type { Intento } from './progreso';

/** Días que pasan hasta que una pregunta en repaso vuelve, del escalón 1 al 5. */
export const DIAS_POR_ESCALON = [1, 3, 10, 30, 60] as const;
export type Escalon = 1 | 2 | 3 | 4 | 5;

/**
 * `instante` es el de la última respuesta. `atraso` son los días desde que tocaba repasarla:
 * 0 si toca hoy, negativo si todavía no toca.
 */
export type MemoriaPregunta =
  | { estado: 'nueva' }
  | { estado: 'fallada'; instante: number }
  | { estado: 'repaso'; escalon: Escalon; atraso: number; instante: number };

export type Memoria = ReadonlyMap<string, MemoriaPregunta>;

const NUEVA: MemoriaPregunta = { estado: 'nueva' };
/** La de un intento con fecha posterior a hoy: cuenta como muy antiguo. */
const FECHA_MUY_ANTIGUA = '2000-01-01';

/** Días de atraso, en `hoyISO`, de una pregunta que se respondió en `fecha` y quedó en ese escalón. */
function atrasoEn(hoyISO: string, fecha: string, escalon: Escalon): number {
  return diasEntre(fecha, hoyISO) - DIAS_POR_ESCALON[escalon - 1];
}

/**
 * El estado de cada pregunta según sus respuestas, de todos los modos. No guarda nada: se calcula al abrir.
 * Una fallada vuelve ya; una acertada vuelve cada vez más tarde, y solo sube de escalón si ya tocaba repasarla.
 * Un intento con fecha futura (un reloj mal puesto) se toma como el más antiguo, para que no esconda la pregunta.
 */
export function calcularMemoria(intentos: readonly Intento[], hoyISO: string): Memoria {
  const enOrden = intentos
    .map((i) =>
      i.fecha > hoyISO
        ? { id: i.preguntaId, correcta: i.correcta, fecha: FECHA_MUY_ANTIGUA, instante: 0 }
        : { id: i.preguntaId, correcta: i.correcta, fecha: i.fecha, instante: i.instante }
    )
    .sort((a, b) => a.instante - b.instante);

  // `escalon` null es fallada.
  const ultimas = new Map<string, { escalon: Escalon | null; fecha: string; instante: number }>();
  for (const { id, correcta, fecha, instante } of enOrden) {
    const previa = ultimas.get(id);
    let escalon: Escalon | null;
    if (!correcta) escalon = null;
    else if (!previa) escalon = 2;
    else if (previa.escalon === null) escalon = 1;
    else if (atrasoEn(fecha, previa.fecha, previa.escalon) >= 0) escalon = Math.min(previa.escalon + 1, 5) as Escalon;
    else escalon = previa.escalon;
    ultimas.set(id, { escalon, fecha, instante });
  }

  const memoria = new Map<string, MemoriaPregunta>();
  for (const [id, { escalon, fecha, instante }] of ultimas) {
    memoria.set(
      id,
      escalon === null
        ? { estado: 'fallada', instante }
        : { estado: 'repaso', escalon, atraso: atrasoEn(hoyISO, fecha, escalon), instante }
    );
  }
  return memoria;
}

/** El estado de una pregunta; nueva si no tiene respuestas. */
export function memoriaDe(memoria: Memoria, id: string): MemoriaPregunta {
  return memoria.get(id) ?? NUEVA;
}

/** En repaso y ya le toca. */
export function estaVencida(m: MemoriaPregunta): boolean {
  return m.estado === 'repaso' && m.atraso >= 0;
}
