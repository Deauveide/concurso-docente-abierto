import type { ComponentePractica, Contexto } from './esquemas';

export const NOMBRES_COMPONENTE: Record<ComponentePractica, string> = {
  'lectura-critica': 'Lectura crítica',
  'razonamiento-cuantitativo': 'Razonamiento cuantitativo',
  'competencias-blandas': 'Competencias blandas',
  pedagogico: 'Pedagogía y normativa',
  disciplinar: 'Disciplinar',
};

export const NOMBRES_AREA: Record<string, string> = {
  'lengua-castellana': 'Lengua Castellana',
};

export function nombreComponente(c: ComponentePractica, area: string): string {
  if (c === 'disciplinar') {
    return `Disciplinar: ${NOMBRES_AREA[area] ?? area}`;
  }
  return NOMBRES_COMPONENTE[c];
}

export const NOMBRES_CONTEXTO: Record<Contexto, string> = {
  rural: 'Rural',
  urbano: 'Urbano',
  'etnico-indigena': 'Étnico: indígena',
  'etnico-afro': 'Étnico: afrocolombiano',
  'etnico-raizal': 'Étnico: raizal',
  'etnico-rom': 'Étnico: Rrom',
  frontera: 'Frontera',
  'conflicto-posconflicto': 'Conflicto y posconflicto',
  ambiental: 'Ambiental',
  migracion: 'Migración',
  'discapacidad-inclusion': 'Discapacidad e inclusión',
};
