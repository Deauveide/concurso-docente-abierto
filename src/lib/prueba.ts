import type { LeccionPublica, PreguntaPublica } from './banco';
import type { ComponentePractica } from './esquemas';
import { leccionDeFalladas } from './lecciones';
import { truncar2 } from './numeros';
import { EJES_REFERENCIA, UMBRAL_REPASO_EJE } from '@concurso/entrenamiento';

export type ModoPrueba = 'diagnostico' | 'simulacro' | 'cuestionario';
export type AjusteTiempo = 'normal' | 'adicional' | 'sin-limite';

/** Minutos de la prueba según el ajuste de tiempo (WCAG 2.2.1). `null` es sin límite. */
export function duracionMinutos(base: number, ajuste: AjusteTiempo): number | null {
  if (ajuste === 'sin-limite') return null;
  if (ajuste === 'adicional') return Math.ceil(base * 1.5);
  return base;
}

/** Los minutos que le tocan a una prueba más corta que su cupo, hacia arriba. */
export function minutosProporcionales(minutos: number, preguntas: number, cupo: number): number {
  return Math.ceil((minutos * preguntas) / cupo);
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

export interface ResultadoEje {
  componente: ComponentePractica;
  eje: string;
  correctas: number;
  total: number;
  porcentaje: number;
  /** Menos de `UMBRAL_REPASO_EJE` de aciertos en 2 preguntas o más: "Repasa este eje". */
  repasar: boolean;
  /** La que explica más de las falladas y sin responder del eje. */
  leccion: LeccionPublica | null;
}

export interface ResultadoPrueba {
  porComponente: ResultadoComponente[];
  porEje: ResultadoEje[];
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

  return {
    porComponente: filas,
    porEje: calificarPorEje(preguntas, respuestas),
    correctas,
    respondidas,
    total,
    puntaje,
  };
}

/**
 * Aciertos por eje. Una pregunta con varios ejes cuenta en cada uno; una sin ejes no aparece.
 * Van primero los ejes en el orden de `EJES_REFERENCIA` y después, si los hay, los que no están allí.
 */
function calificarPorEje(
  preguntas: readonly PreguntaPublica[],
  respuestas: Readonly<Record<string, string>>
): ResultadoEje[] {
  const cuentas = new Map<string, ResultadoEje>();
  const falladas = new Map<ResultadoEje, PreguntaPublica[]>();
  for (const p of preguntas) {
    for (const eje of new Set(p.ejes)) {
      const clave = `${p.componente}|${eje}`;
      const fila =
        cuentas.get(clave) ??
        { componente: p.componente, eje, correctas: 0, total: 0, porcentaje: 0, repasar: false, leccion: null };
      cuentas.set(clave, fila);
      fila.total++;
      if (respuestas[p.id] === p.clave) fila.correctas++;
      else falladas.set(fila, [...(falladas.get(fila) ?? []), p]);
    }
  }

  const orden: string[] = [];
  for (const [componente, ejes] of Object.entries(EJES_REFERENCIA.porComponente)) {
    for (const e of ejes) orden.push(`${componente}|${e.id}`);
  }
  const posicion = (clave: string) => {
    const i = orden.indexOf(clave);
    return i === -1 ? orden.length : i;
  };

  const filas = [...cuentas.entries()]
    .sort(([a], [b]) => posicion(a) - posicion(b))
    .map(([, f]) => f);
  for (const f of filas) {
    f.porcentaje = Math.round((f.correctas / f.total) * 100);
    // Con una sola pregunta no se puede juzgar un eje.
    f.leccion = leccionDeFalladas(falladas.get(f) ?? []);
    f.repasar = f.total >= 2 && f.correctas / f.total < UMBRAL_REPASO_EJE;
  }
  return filas;
}

/** "Acertaste c de t preguntas.", con "pregunta" en singular cuando t es 1. */
export function textoAciertos(correctas: number, total: number): string {
  return `Acertaste ${correctas} de ${total} ${total === 1 ? 'pregunta' : 'preguntas'}.`;
}
