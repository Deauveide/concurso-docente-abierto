import type { BancoComponente, PreguntaPublica } from './banco';
import type { ComponentePractica, Contexto } from './esquemas';
import type { FormatoDiagnostico } from '../motor/entrenamiento';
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

/** El banco con las preguntas que tienen el contexto, o cuyo caso lo tiene. Sin contexto, el mismo banco. */
export function filtrarPorContexto(banco: BancoComponente, contexto?: Contexto): BancoComponente {
  if (!contexto) return banco;
  const preguntas = banco.preguntas.filter((p) => {
    const enPregunta = p.contextos.includes(contexto);
    const enCaso = p.caso ? Boolean(banco.casos[p.caso]?.contextos.includes(contexto)) : false;
    return enPregunta || enCaso;
  });
  return { ...banco, preguntas };
}

export function ordenarParaPractica(
  banco: BancoComponente,
  azar: () => number,
  contexto?: Contexto
): PreguntaPublica[] {
  const unidades = agruparEnUnidades(filtrarPorContexto(banco, contexto));
  return barajar(unidades, azar).flatMap((u) => u.preguntas);
}

/**
 * Elige las preguntas de una prueba, con casos completos. Por componente se busca, de forma exacta, el conjunto
 * de unidades que suma el mayor total sin pasar del cupo y, entre los de igual total, el que trae más preguntas
 * que no están en `vistas`; entre los empatados queda el primero sobre las unidades barajadas (el azar decide).
 */
export function seleccionarPrueba(
  bancos: readonly BancoComponente[],
  cuantas: (c: ComponentePractica) => number,
  azar: () => number,
  vistas: ReadonlySet<string> = new Set()
): PreguntaPublica[] {
  return bancos.flatMap((banco) => {
    const cupo = cuantas(banco.componente);
    // total -> el conjunto con más preguntas no vistas que lo suma.
    let estados = new Map<number, { nuevas: number; unidades: Unidad[] }>([[0, { nuevas: 0, unidades: [] }]]);
    for (const u of barajar(agruparEnUnidades(banco), azar)) {
      const nuevasDeLaUnidad = u.preguntas.filter((p) => !vistas.has(p.id)).length;
      const siguientes = new Map(estados);
      for (const [total, e] of estados) {
        const suma = total + u.preguntas.length;
        if (suma > cupo) continue;
        const nuevas = e.nuevas + nuevasDeLaUnidad;
        const previo = siguientes.get(suma);
        if (!previo || nuevas > previo.nuevas) siguientes.set(suma, { nuevas, unidades: [...e.unidades, u] });
      }
      estados = siguientes;
    }
    return estados.get(Math.max(...estados.keys()))!.unidades.flatMap((u) => u.preguntas);
  });
}

type Niveles = Record<1 | 2 | 3, number>;

/** Cuántas preguntas de cada nivel suman unas unidades; es la clave de la búsqueda. */
function contarNiveles(u: Unidad): Niveles {
  const cuenta: Niveles = { 1: 0, 2: 0, 3: 0 };
  for (const p of u.preguntas) cuenta[p.dificultad] += 1;
  return cuenta;
}

/**
 * Elige las preguntas del diagnóstico. Sin `porDificultad` es `seleccionarPrueba` con la misma cuota
 * para todos. Con él, cada componente sale repartido por nivel.
 *
 * Un caso entra completo o no entra. Por componente se busca, de forma exacta, el conjunto de
 * unidades que:
 * 1) suma el mayor total sin pasar de `preguntasPorComponente`;
 * 2) entre esos, deja más preguntas dentro del cupo de su nivel;
 * 3) entre los empatados, queda con el primero que halla sobre las unidades barajadas (el azar decide).
 * La búsqueda es una programación dinámica sobre los conteos por nivel: unos pocos cientos de
 * estados por componente.
 *
 * Dentro del componente las unidades salen de fácil a difícil por su dificultad media: un caso con
 * preguntas de niveles distintos se ordena como un bloque, con sus preguntas juntas y en orden de id.
 */
export function seleccionarDiagnostico(
  bancos: readonly BancoComponente[],
  formato: FormatoDiagnostico,
  azar: () => number
): PreguntaPublica[] {
  const cupos = formato.porDificultad;
  if (!cupos) return seleccionarPrueba(bancos, () => formato.preguntasPorComponente, azar);

  const tope = formato.preguntasPorComponente;
  const seleccionadas: PreguntaPublica[] = [];

  for (const banco of bancos) {
    const unidades = barajar(agruparEnUnidades(banco), azar);

    // clave "n1,n2,n3" -> unidades elegidas para llegar ahí. Se conserva el primer camino hallado.
    let estados = new Map<string, { cuenta: Niveles; unidades: Unidad[] }>();
    estados.set('0,0,0', { cuenta: { 1: 0, 2: 0, 3: 0 }, unidades: [] });
    for (const u of unidades) {
      const extra = contarNiveles(u);
      const siguientes = new Map(estados);
      for (const e of estados.values()) {
        const cuenta: Niveles = {
          1: e.cuenta[1] + extra[1],
          2: e.cuenta[2] + extra[2],
          3: e.cuenta[3] + extra[3],
        };
        if (cuenta[1] + cuenta[2] + cuenta[3] > tope) continue;
        const clave = `${cuenta[1]},${cuenta[2]},${cuenta[3]}`;
        if (!siguientes.has(clave)) siguientes.set(clave, { cuenta, unidades: [...e.unidades, u] });
      }
      estados = siguientes;
    }

    const dentroDelCupo = (c: Niveles) =>
      Math.min(c[1], cupos[1]) + Math.min(c[2], cupos[2]) + Math.min(c[3], cupos[3]);
    let mejor: { cuenta: Niveles; unidades: Unidad[] } | null = null;
    for (const e of estados.values()) {
      const total = e.cuenta[1] + e.cuenta[2] + e.cuenta[3];
      if (!mejor) {
        mejor = e;
        continue;
      }
      const totalMejor = mejor.cuenta[1] + mejor.cuenta[2] + mejor.cuenta[3];
      if (
        total > totalMejor ||
        (total === totalMejor && dentroDelCupo(e.cuenta) > dentroDelCupo(mejor.cuenta))
      ) {
        mejor = e;
      }
    }

    const media = (u: Unidad) =>
      u.preguntas.reduce((suma, p) => suma + p.dificultad, 0) / u.preguntas.length;
    const ordenadas = [...(mejor?.unidades ?? [])].sort((a, b) => media(a) - media(b));
    for (const u of ordenadas) seleccionadas.push(...u.preguntas);
  }

  return seleccionadas;
}
