import { describe, it, expect } from 'vitest';
import { formatearFecha, fechaColombia, diasEntre, estadoCierre } from '../../src/lib/fechas';

describe('formatearFecha', () => {
  it('muestra la fecha en español sin correrse un día', () => {
    expect(formatearFecha(new Date('2026-11-20'))).toBe('20 de noviembre de 2026');
  });
});

describe('fechaColombia', () => {
  it('usa la fecha de Bogotá y no la de UTC por la noche', () => {
    expect(fechaColombia(new Date('2026-11-21T03:00:00Z'))).toBe('2026-11-20'); // 22:00 en Bogotá
  });
  it('de día coincide con UTC', () => {
    expect(fechaColombia(new Date('2026-11-20T15:00:00Z'))).toBe('2026-11-20');
  });
});

describe('diasEntre', () => {
  it('cuenta días de calendario', () => {
    expect(diasEntre('2026-11-20', '2027-01-15')).toBe(56);
    expect(diasEntre('2027-01-15', '2027-01-15')).toBe(0);
    expect(diasEntre('2027-01-16', '2027-01-15')).toBe(-1);
  });
});

describe('estadoCierre', () => {
  it('cubre los cuatro estados', () => {
    expect(estadoCierre('2026-11-20', null)).toEqual({ tipo: 'sin-fecha' });
    expect(estadoCierre('2026-11-20', '2027-01-15')).toEqual({ tipo: 'abierto', dias: 56 });
    expect(estadoCierre('2027-01-15', '2027-01-15')).toEqual({ tipo: 'hoy' });
    expect(estadoCierre('2027-01-16', '2027-01-15')).toEqual({ tipo: 'cerrado' });
  });
});
