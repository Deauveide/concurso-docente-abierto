import { describe, expect, it } from 'vitest';
import {
  acumularTiempo,
  claveCronometroOculto,
  DURACION_MAXIMA_MS,
  duracionValida,
  formatearCronometro,
} from '../../src/lib/tiempo';

describe('duracionValida', () => {
  it('rechaza 0, negativos, decimales y NaN', () => {
    expect(duracionValida(0)).toBe(false);
    expect(duracionValida(-5)).toBe(false);
    expect(duracionValida(1.5)).toBe(false);
    expect(duracionValida(Number.NaN)).toBe(false);
  });
  it('acepta hasta el máximo de 15 minutos y no más', () => {
    expect(DURACION_MAXIMA_MS).toBe(15 * 60_000);
    expect(duracionValida(1)).toBe(true);
    expect(duracionValida(15 * 60_000)).toBe(true);
    expect(duracionValida(15 * 60_000 + 1)).toBe(false);
  });
  it('descarta una pregunta abandonada 40 minutos', () => {
    expect(duracionValida(40 * 60_000)).toBe(false);
  });
});

describe('acumularTiempo', () => {
  it('suma dos visitas a la misma pregunta y devuelve una copia', () => {
    const base = Object.freeze({ a: 1000 });
    const una = acumularTiempo(base, 'p1', 0, 2000);
    const dos = acumularTiempo(una, 'p1', 5000, 8000);
    expect(dos).toEqual({ a: 1000, p1: 5000 });
    expect(base).toEqual({ a: 1000 });
  });
  it('ignora hasta menor o igual que desde', () => {
    expect(acumularTiempo({}, 'p1', 5000, 4000)).toEqual({});
    expect(acumularTiempo({}, 'p1', 5000, 5000)).toEqual({});
  });
});

describe('formatearCronometro', () => {
  it('da m:ss', () => {
    expect(formatearCronometro(65_000)).toBe('1:05');
    expect(formatearCronometro(0)).toBe('0:00');
    expect(formatearCronometro(600_000)).toBe('10:00');
    expect(formatearCronometro(-3)).toBe('0:00');
  });
});

describe('claveCronometroOculto', () => {
  it('usa el prefijo del paquete', () => {
    expect(claveCronometroOculto()).toMatch(/:cronometro-oculto:v1$/);
  });
});
