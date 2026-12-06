import { describe, expect, it } from 'vitest';
import { formatearNumero, leerNumero, truncar2 } from '../../src/lib/numeros';

describe('leerNumero', () => {
  it('vacío es 0', () => expect(leerNumero('')).toBe(0));
  it('acepta coma decimal', () => expect(leerNumero('2,5')).toBe(2.5));
  it('acepta punto decimal', () => expect(leerNumero('2.5')).toBe(2.5));
  it('ignora espacios', () => expect(leerNumero(' 3 ')).toBe(3));
  it('texto no numérico es null', () => expect(leerNumero('abc')).toBeNull());
  it('negativos son null', () => expect(leerNumero('-1')).toBeNull());
  it('varias comas es null', () => expect(leerNumero('1,2,3')).toBeNull());
});

describe('formatearNumero', () => {
  it('usa coma decimal', () => expect(formatearNumero(11.7)).toBe('11,7'));
  it('enteros sin decimales', () => expect(formatearNumero(39)).toBe('39'));
  it('máximo 2 decimales', () => expect(formatearNumero(9.456)).toBe('9,46'));
});

describe('truncar2', () => {
  it('no sufre error de coma flotante', () => {
    expect(truncar2(2.35)).toBe(2.35);
    expect(truncar2(1.999)).toBe(1.99);
  });
});
