import { describe, expect, it } from 'vitest';
import { conPuntoFinal, recortar } from '../../src/lib/textos';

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

describe('conPuntoFinal', () => {
  it('agrega el punto solo si el texto no termina ya en un signo de cierre', () => {
    expect(conPuntoFinal('Sí')).toBe('Sí.');
    expect(conPuntoFinal('Dijo «sí»')).toBe('Dijo «sí».');
    for (const texto of ['Sí.', '¿Sí?', '¡Sí!', 'Sigue…', 'Dijo «sí.»']) expect(conPuntoFinal(texto)).toBe(texto);
  });
});
