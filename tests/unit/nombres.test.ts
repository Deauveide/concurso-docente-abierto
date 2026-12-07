import { describe, expect, it } from 'vitest';
import { CONTEXTOS } from '../../src/lib/esquemas';
import { NOMBRES_CONTEXTO, nombreComponente } from '../../src/lib/nombres';

describe('nombres de componentes y contextos', () => {
  it('formatea nombres de componentes correctamente', () => {
    expect(nombreComponente('disciplinar', 'lengua-castellana')).toBe(
      'Disciplinar: Lengua Castellana'
    );
    expect(nombreComponente('pedagogico', 'lengua-castellana')).toBe('Pedagogía y normativa');
  });

  it('un componente por área sin área activa se nombra solo', () => {
    expect(nombreComponente('disciplinar', null)).toBe('Disciplinar');
    expect(nombreComponente('pedagogico', null)).toBe('Pedagogía y normativa');
  });

  it('tiene nombres para todos los contextos existentes', () => {
    expect(Object.keys(NOMBRES_CONTEXTO).sort()).toEqual([...CONTEXTOS].sort());
  });
});
