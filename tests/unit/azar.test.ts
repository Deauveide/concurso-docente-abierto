import { describe, expect, it } from 'vitest';
import { barajar, crearAzar, hashTexto } from '../../src/lib/azar';

describe('azar', () => {
  it('genera secuencias deterministas a partir de la semilla', () => {
    const a = crearAzar(42);
    const b = crearAzar(42);
    expect([a(), a(), a()]).toEqual([b(), b(), b()]);
    expect(crearAzar(1)()).not.toBe(crearAzar(2)());
  });

  it('baraja sin mutar la lista original', () => {
    const lista = [1, 2, 3, 4, 5, 6];
    const r = barajar(lista, crearAzar(7));
    expect([...r].sort()).toEqual([1, 2, 3, 4, 5, 6]);
    expect(lista).toEqual([1, 2, 3, 4, 5, 6]);
  });

  it('calcula hash FNV-1a de 32 bits', () => {
    expect(hashTexto('')).toBe(0x811c9dc5);
    expect(hashTexto('a')).toBe(0xe40c292c);
  });
});
