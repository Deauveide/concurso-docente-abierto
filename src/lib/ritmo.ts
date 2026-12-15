import { DOMINIO } from '@concurso/entrenamiento';
import { COMPONENTES_PRACTICA, type ComponentePractica } from './esquemas';
import { formatearNumero } from './numeros';
import type { Intento } from './progreso';
import { duracionValida } from './tiempo';

export type Ritmo =
  | { estado: 'sin-datos'; mediciones: number }
  | { estado: 'con-datos'; minutosPorPregunta: number; mediciones: number };

export interface ReglasRitmo {
  ventana: number;
  minimo: number;
}

/**
 * Minutos por pregunta de cada componente: media de los últimos `ventana` intentos con una duración válida
 * (por `instante`). Los intentos sin `duracionMs` y las mediciones abandonadas (más de 15 minutos) no cuentan;
 * con menos de `minimo` mediciones no hay datos.
 */
export function calcularRitmo(
  intentos: readonly Intento[],
  reglas: ReglasRitmo = DOMINIO
): Record<ComponentePractica, Ritmo> {
  const resultado = {} as Record<ComponentePractica, Ritmo>;
  for (const c of COMPONENTES_PRACTICA) {
    const medidos = intentos
      .filter((i) => i.componente === c && i.duracionMs !== undefined && duracionValida(i.duracionMs))
      .sort((a, b) => b.instante - a.instante)
      .slice(0, reglas.ventana);
    if (medidos.length < reglas.minimo || medidos.length === 0) {
      resultado[c] = { estado: 'sin-datos', mediciones: medidos.length };
      continue;
    }
    const totalMs = medidos.reduce((suma, i) => suma + (i.duracionMs ?? 0), 0);
    const minutos = Math.round((totalMs / medidos.length / 60_000) * 10) / 10;
    resultado[c] = { estado: 'con-datos', minutosPorPregunta: minutos, mediciones: medidos.length };
  }
  return resultado;
}

/** Minutos con a lo sumo 1 decimal, con coma (3 se ve «3», 3,14 se ve «3,1»). */
export function formatearMinutos(min: number): string {
  return formatearNumero(Math.round(min * 10) / 10);
}

export function textoRitmo(nombre: string, r: Ritmo, meta: number): string {
  if (r.estado === 'sin-datos') return `${nombre}: aún no hay tiempos suficientes`;
  return `${nombre}: ${formatearMinutos(r.minutosPorPregunta)} min por pregunta · meta ${formatearNumero(meta)}`;
}
