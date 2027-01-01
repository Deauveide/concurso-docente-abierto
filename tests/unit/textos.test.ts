import { describe, expect, it } from 'vitest';
import { recortar } from '../../src/lib/textos';

describe('recortar', () => {
  it('corta en una palabra completa y agrega «…» solo si cortó', () => {
    expect(recortar('uno dos tres', 8)).toBe('uno dos…');
    expect(recortar('uno dos', 8)).toBe('uno dos');
    expect(recortar('uno dos tres', 10)).toBe('uno dos…');
  });

  it('no deja una coma o un espacio antes de los puntos suspensivos', () => {
    expect(recortar('uno, dos y tres', 6)).toBe('uno…');
  });

  it('una sola palabra más larga que el tope se corta donde cae', () => {
    expect(recortar('electroencefalografista', 8)).toBe('electro…');
  });
});
