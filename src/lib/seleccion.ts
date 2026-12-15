import type { BancoComponente, PreguntaPublica } from './banco';
import type { ComponentePractica, Contexto } from './esquemas';
import { barajar } from './azar';

export interface Unidad {
  caso: string | null;
  preguntas: PreguntaPublica[];
}

export function agruparEnUnidades(banco: BancoComponente): Unidad[] {
  const unidadesMap = new Map<string, PreguntaPublica[]>();
  const sueltas: PreguntaPublica[] = [];

  for (const p of banco.preguntas) {
    if (p.caso) {
      const arr = unidadesMap.get(p.caso) ?? [];
      arr.push(p);
      unidadesMap.set(p.caso, arr);
    } else {
      sueltas.push(p);
    }
  }

  const unidades: Unidad[] = [];
  for (const [caso, preguntas] of unidadesMap.entries()) {
    unidades.push({
      caso,
      preguntas: [...preguntas].sort((a, b) => a.id.localeCompare(b.id)),
    });
  }
  for (const p of sueltas) {
    unidades.push({
      caso: null,
      preguntas: [p],
    });
  }

  return unidades.sort((a, b) => a.preguntas[0].id.localeCompare(b.preguntas[0].id));
}

export function ordenarParaPractica(
  banco: BancoComponente,
  azar: () => number,
  contexto?: Contexto
): PreguntaPublica[] {
  const unidades = agruparEnUnidades(banco);
  const unidadesBarajadas = barajar(unidades, azar);

  let preguntas = unidadesBarajadas.flatMap((u) => u.preguntas);
  if (contexto) {
    preguntas = preguntas.filter((p) => {
      const enPregunta = p.contextos.includes(contexto);
      const enCaso = p.caso ? Boolean(banco.casos[p.caso]?.contextos.includes(contexto)) : false;
      return enPregunta || enCaso;
    });
  }
  return preguntas;
}

export function seleccionarPrueba(
  bancos: readonly BancoComponente[],
  cuantas: (c: ComponentePractica) => number,
  azar: () => number
): PreguntaPublica[] {
  const seleccionadas: PreguntaPublica[] = [];

  for (const banco of bancos) {
    const meta = cuantas(banco.componente);
    let faltan = meta;
    const unidades = barajar(agruparEnUnidades(banco), azar);

    for (const unidad of unidades) {
      if (unidad.preguntas.length <= faltan) {
        seleccionadas.push(...unidad.preguntas);
        faltan -= unidad.preguntas.length;
      }
      if (faltan <= 0) break;
    }
  }

  return seleccionadas;
}

type Niveles = Record<1 | 2 | 3, number>;

export interface FormatoDiagnostico {
  preguntasPorComponente: number;
  porDificultad?: Niveles;
}

/**
 * Elige las preguntas del diagnóstico. Sin `porDificultad` es `seleccionarPrueba` con la misma cuota
 * para todos. Con él, cada componente sale repartido por nivel y ordenado de fácil a difícil.
 * Un caso entra completo o no entra, así que se llena en tres pasadas sobre las unidades barajadas:
 * 1) lo que cabe en el cupo de cada nivel; 2) lo que cabe en el total; 3) si aún sobran cupos,
 * se queda con lo que hay.
 */
export function seleccionarDiagnostico(
  bancos: readonly BancoComponente[],
  formato: FormatoDiagnostico,
  azar: () => number
): PreguntaPublica[] {
  const cupos = formato.porDificultad;
  if (!cupos) return seleccionarPrueba(bancos, () => formato.preguntasPorComponente, azar);

  const total = formato.preguntasPorComponente;
  const seleccionadas: PreguntaPublica[] = [];

  for (const banco of bancos) {
    const unidades = barajar(agruparEnUnidades(banco), azar);
    const elegidas = new Set<Unidad>();
    const cuenta: Niveles = { 1: 0, 2: 0, 3: 0 };
    let n = 0;

    const tomar = (u: Unidad) => {
      elegidas.add(u);
      n += u.preguntas.length;
      for (const p of u.preguntas) cuenta[p.dificultad] += 1;
    };
    const cabeEnNiveles = (u: Unidad) => {
      const extra: Niveles = { 1: 0, 2: 0, 3: 0 };
      for (const p of u.preguntas) extra[p.dificultad] += 1;
      return ([1, 2, 3] as const).every((k) => cuenta[k] + extra[k] <= cupos[k]);
    };

    for (const u of unidades) {
      if (n + u.preguntas.length <= total && cabeEnNiveles(u)) tomar(u);
    }
    for (const u of unidades) {
      if (!elegidas.has(u) && n + u.preguntas.length <= total) tomar(u);
    }

    const media = (u: Unidad) => u.preguntas.reduce((s, p) => s + p.dificultad, 0) / u.preguntas.length;
    const ordenadas = unidades.filter((u) => elegidas.has(u));
    ordenadas.sort((a, b) => media(a) - media(b));
    for (const u of ordenadas) seleccionadas.push(...u.preguntas);
  }

  return seleccionadas;
}
