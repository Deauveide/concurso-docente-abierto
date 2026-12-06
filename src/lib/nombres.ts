import { PAQUETE } from '@concurso/paquete';
import type { ComponentePractica, Contexto } from './esquemas';

/** Los nombres visibles de componentes, áreas y contextos los declara el paquete del concurso. */
export const NOMBRES_COMPONENTE = Object.fromEntries(PAQUETE.componentes.map((c) => [c.id, c.nombre])) as Record<
  ComponentePractica,
  string
>;

export const NOMBRES_AREA: Record<string, string> = PAQUETE.areas;

export function nombreComponente(c: ComponentePractica, area: string): string {
  if (c === 'disciplinar') {
    return `Disciplinar: ${NOMBRES_AREA[area] ?? area}`;
  }
  return NOMBRES_COMPONENTE[c];
}

export const NOMBRES_CONTEXTO = Object.fromEntries(PAQUETE.contextos.map((c) => [c.id, c.nombre])) as Record<
  Contexto,
  string
>;
