import { describe, it, expect } from 'vitest';
import { formatearFecha } from '../../src/lib/fechas';

describe('formatearFecha', () => {
  it('muestra la fecha en español sin correrse un día', () => {
    expect(formatearFecha(new Date('2026-11-20'))).toBe('20 de noviembre de 2026');
  });
});
