import type { LeccionPublica, PreguntaPublica } from './banco';
import { COMPONENTES_PRACTICA, type ComponentePractica } from './esquemas';
import { estaVencida, memoriaDe, type Memoria } from './memoria';

/** La lección que explica más de las preguntas falladas; en empate, la primera por id. Null si ninguna tiene. */
export function leccionDeFalladas(falladas: readonly PreguntaPublica[]): LeccionPublica | null {
  const cuentas = new Map<string, { leccion: LeccionPublica; cuantas: number }>();
  for (const { leccion } of falladas) {
    // Un banco guardado de una versión anterior no trae el campo.
    if (!leccion) continue;
    cuentas.set(leccion.id, { leccion, cuantas: (cuentas.get(leccion.id)?.cuantas ?? 0) + 1 });
  }
  const [primera] = [...cuentas.values()].sort(
    (a, b) => b.cuantas - a.cuantas || a.leccion.id.localeCompare(b.leccion.id)
  );
  return primera?.leccion ?? null;
}

interface LeccionDelIndice {
  id: string;
  data: { componente?: string; orden: number };
}

export interface GrupoDeLecciones<L> {
  /** Null para las que hablan de la prueba y no de un componente de práctica. */
  componente: ComponentePractica | null;
  lecciones: L[];
}

/** Las lecciones por componente, en el orden del paquete; dentro, «qué evalúa» primero y luego por orden y por id. */
export function agruparLecciones<L extends LeccionDelIndice>(lecciones: readonly L[]): GrupoDeLecciones<L>[] {
  const esQueEvalua = (l: L) => (l.id.endsWith('/que-evalua') ? 0 : 1);
  const enOrden = [...lecciones].sort(
    (a, b) => esQueEvalua(a) - esQueEvalua(b) || a.data.orden - b.data.orden || a.id.localeCompare(b.id)
  );
  const componenteDe = (l: L) => COMPONENTES_PRACTICA.find((c) => c === l.data.componente) ?? null;
  return [null, ...COMPONENTES_PRACTICA]
    .map((componente) => ({ componente, lecciones: enOrden.filter((l) => componenteDe(l) === componente) }))
    .filter((g) => g.lecciones.length > 0);
}

/** Cuántas de estas preguntas toca repasar hoy: las falladas y las vencidas. */
export function contarPorRepasar(preguntas: readonly PreguntaPublica[], memoria: Memoria): number {
  return preguntas.filter((p) => {
    const m = memoriaDe(memoria, p.id);
    return m.estado === 'fallada' || estaVencida(m);
  }).length;
}
