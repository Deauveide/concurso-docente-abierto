import type { BancoComponente, PreguntaPublica } from './banco';
import type { ComponentePractica } from './esquemas';
import { barajar } from './azar';
import { agruparEnUnidades } from './seleccion';

export type ModoCuestionario = 'retroalimentacion' | 'prueba-escrita';

export interface ConfigCuestionario {
  modo: ModoCuestionario;
  componentes: ComponentePractica[];
  ejes: Partial<Record<ComponentePractica, string[]>>;
  cuantas: number;
}

/** La consulta que abre el cuestionario con esos ejes marcados; la lee `seleccionDeDireccion`. */
export function consultaDeEjes(ejes: readonly { componente: string; id: string }[]): string {
  return `?ejes=${[...new Set(ejes.map((e) => `${e.componente}/${e.id}`))].join(',')}`;
}

/**
 * Deja los componentes elegidos y, dentro de cada uno con ejes elegidos, las preguntas que comparten
 * al menos un eje con la selección. Un caso se conserva si le queda al menos una pregunta.
 */
export function filtrarBancos(
  bancos: readonly BancoComponente[],
  config: Pick<ConfigCuestionario, 'componentes' | 'ejes'>
): BancoComponente[] {
  return bancos
    .filter((b) => config.componentes.includes(b.componente))
    .map((b) => {
      const elegidos = config.ejes[b.componente] ?? [];
      if (elegidos.length === 0) return b;
      const preguntas = b.preguntas.filter((p) => p.ejes.some((e) => elegidos.includes(e)));
      const casosUsados = new Set(preguntas.map((p) => p.caso));
      const casos = Object.fromEntries(
        Object.entries(b.casos).filter(([id]) => casosUsados.has(id))
      );
      return { ...b, preguntas, casos };
    });
}

/**
 * Baraja las unidades (un caso con sus preguntas, o una pregunta suelta) de todos los bancos y toma
 * unidades completas mientras quepan en `cuantas`. Si una unidad no cabe, sigue con la siguiente.
 */
export function seleccionarCuestionario(
  bancos: readonly BancoComponente[],
  cuantas: number,
  azar: () => number
): PreguntaPublica[] {
  const unidades = barajar(bancos.flatMap((b) => agruparEnUnidades(b)), azar);
  const seleccionadas: PreguntaPublica[] = [];
  let faltan = cuantas;
  for (const unidad of unidades) {
    if (faltan <= 0) break;
    if (unidad.preguntas.length <= faltan) {
      seleccionadas.push(...unidad.preguntas);
      faltan -= unidad.preguntas.length;
    }
  }
  return seleccionadas;
}

export function disponibles(bancos: readonly BancoComponente[]): number {
  return bancos.reduce((suma, b) => suma + b.preguntas.length, 0);
}
