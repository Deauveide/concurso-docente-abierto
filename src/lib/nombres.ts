import { PAQUETE } from '@concurso/paquete';
import { COMPONENTES_POR_AREA, type ComponentePractica, type Contexto } from './esquemas';

/** Los nombres visibles de componentes, áreas y contextos los declara el paquete del concurso. */
export const NOMBRES_COMPONENTE = Object.fromEntries(PAQUETE.componentes.map((c) => [c.id, c.nombre])) as Record<
  ComponentePractica,
  string
>;

export const NOMBRES_AREA: Record<string, string> = PAQUETE.areas;

/** El nombre de un componente; si es `porArea` y hay área, con el área: "Disciplinar: Lengua Castellana". */
export function nombreComponente(c: ComponentePractica, area: string | null): string {
  if (COMPONENTES_POR_AREA.includes(c) && area !== null) {
    return `${NOMBRES_COMPONENTE[c]}: ${NOMBRES_AREA[area] ?? area}`;
  }
  return NOMBRES_COMPONENTE[c];
}

export const NOMBRES_CONTEXTO = Object.fromEntries(PAQUETE.contextos.map((c) => [c.id, c.nombre])) as Record<
  Contexto,
  string
>;
