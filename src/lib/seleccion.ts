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
