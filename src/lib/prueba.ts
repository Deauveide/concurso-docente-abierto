import type { PreguntaPublica } from './banco';
import type { ComponentePractica } from './esquemas';
import { truncar2 } from './antecedentes';

export type ModoPrueba = 'diagnostico' | 'simulacro' | 'cuestionario';
export type AjusteTiempo = 'normal' | 'adicional' | 'sin-limite';

/** Minutos de la prueba según el ajuste de tiempo (WCAG 2.2.1). `null` es sin límite. */
export function duracionMinutos(base: number, ajuste: AjusteTiempo): number | null {
  if (ajuste === 'sin-limite') return null;
  if (ajuste === 'adicional') return Math.ceil(base * 1.5);
  return base;
}

/** Milisegundos que quedan, nunca negativos. `null` si la prueba no tiene límite. */
export function tiempoRestante(inicio: number, minutos: number | null, ahora: number): number | null {
  if (minutos === null) return null;
  return Math.max(0, inicio + minutos * 60_000 - ahora);
}

function dosCifras(n: number): string {
  return String(n).padStart(2, '0');
}

/** `h:mm:ss` desde una hora y `mm:ss` antes; redondea al segundo hacia arriba. */
export function formatearReloj(ms: number): string {
  const total = Math.ceil(Math.max(0, ms) / 1000);
  const horas = Math.floor(total / 3600);
  const minutos = Math.floor((total % 3600) / 60);
  const segundos = total % 60;
  if (horas > 0) return `${horas}:${dosCifras(minutos)}:${dosCifras(segundos)}`;
  return `${dosCifras(minutos)}:${dosCifras(segundos)}`;
}

export interface ResultadoComponente {
  componente: ComponentePractica;
  correctas: number;
  respondidas: number;
  total: number;
  porcentaje: number;
}

export interface ResultadoPrueba {
  porComponente: ResultadoComponente[];
  correctas: number;
  respondidas: number;
  total: number;
  puntaje: number;
}

/**
 * Califica una prueba. Las preguntas sin responder cuentan como incorrectas.
 * Sin pesos, el puntaje es el porcentaje de aciertos; con pesos, el promedio ponderado
 * de los porcentajes de los componentes presentes. Se trunca a dos decimales.
 */
export function calificarPrueba(
  preguntas: readonly PreguntaPublica[],
  respuestas: Readonly<Record<string, string>>,
  pesos: Partial<Record<ComponentePractica, number>> | null
): ResultadoPrueba {
  const porComponente = new Map<ComponentePractica, ResultadoComponente>();
  let correctas = 0;
  let respondidas = 0;

  for (const p of preguntas) {
    const fila =
      porComponente.get(p.componente) ??
      { componente: p.componente, correctas: 0, respondidas: 0, total: 0, porcentaje: 0 };
    porComponente.set(p.componente, fila);
    fila.total++;
    const elegida = respuestas[p.id];
    if (elegida !== undefined) {
      fila.respondidas++;
      respondidas++;
      if (elegida === p.clave) {
        fila.correctas++;
        correctas++;
      }
    }
  }

  const filas = [...porComponente.values()];
  for (const f of filas) f.porcentaje = Math.round((f.correctas / f.total) * 100);

  const total = preguntas.length;
  let puntaje = 0;
  if (total > 0) {
    if (pesos === null) {
      puntaje = truncar2((correctas / total) * 100);
    } else {
      let suma = 0;
      let sumaPesos = 0;
      for (const f of filas) {
        const peso = pesos[f.componente] ?? 0;
        suma += peso * ((f.correctas / f.total) * 100);
        sumaPesos += peso;
      }
      puntaje = sumaPesos > 0 ? truncar2(suma / sumaPesos) : 0;
    }
  }

  return { porComponente: filas, correctas, respondidas, total, puntaje };
}
