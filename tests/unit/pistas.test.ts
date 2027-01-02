import { describe, expect, it } from 'vitest';
import { medirAtajos, correctaEsLaIntermedia, medirPistas, UMBRALES_PISTAS } from '../contenido/pistas';

/** Una pregunta de ejemplo: cada opción es un texto de `largos[i]` letras; la clave es `clave`. */
function pregunta(largos: number[], clave: string) {
  const letras = ['a', 'b', 'c', 'd'];
  return { opciones: largos.map((n, i) => ({ id: letras[i], texto: 'x'.repeat(n) })), clave };
}

describe('medirPistas', () => {
  it('2 de 4 preguntas con la correcta más larga dan una proporción de 0,5', () => {
    const medida = medirPistas([
      pregunta([30, 10, 10], 'a'),
      pregunta([10, 30, 10], 'b'),
      pregunta([30, 10, 10], 'b'),
      pregunta([10, 10, 30], 'a'),
    ]);
    expect(medida.preguntas).toBe(4);
    expect(medida.proporcionMasLarga).toBe(0.5);
  });

  it('un empate de largo no cuenta como «más larga»', () => {
    expect(medirPistas([pregunta([20, 20, 10], 'a')]).proporcionMasLarga).toBe(0);
  });

  it('1 de 4 preguntas con la correcta más corta da una proporción de 0,25', () => {
    const medida = medirPistas([
      pregunta([10, 30, 30], 'a'),
      pregunta([30, 10, 30], 'a'),
      pregunta([30, 30, 30], 'c'),
      pregunta([30, 20, 10], 'b'),
    ]);
    expect(medida.proporcionMasCorta).toBe(0.25);
  });

  it('un empate de largo no cuenta como «más corta»', () => {
    expect(medirPistas([pregunta([10, 10, 20], 'a')]).proporcionMasCorta).toBe(0);
  });

  it('opciones de 10, 10 y 20 caracteres con la correcta en 20 dan un largo relativo de 2', () => {
    expect(medirPistas([pregunta([10, 10, 20], 'c')]).mediaLargoRelativo).toBe(2);
  });

  it('el largo no cuenta los espacios de los extremos', () => {
    const p = {
      opciones: [
        { id: 'a', texto: '   corta   ' },
        { id: 'b', texto: 'larguita' },
        { id: 'c', texto: 'media' },
      ],
      clave: 'a',
    };
    expect(medirPistas([p]).proporcionMasLarga).toBe(0);
  });

  it('el reparto de la clave da la fracción de preguntas por letra', () => {
    const medida = medirPistas([
      pregunta([10, 10, 10], 'a'),
      pregunta([10, 10, 10], 'a'),
      pregunta([10, 10, 10], 'b'),
      pregunta([10, 10, 10], 'c'),
    ]);
    expect(medida.repartoClave).toEqual({ a: 0.5, b: 0.25, c: 0.25 });
  });

  it('2 de 4 preguntas con la correcta de largo intermedio dan una proporción de 0,5', () => {
    const medida = medirPistas([
      pregunta([10, 20, 30], 'b'),
      pregunta([30, 20, 10], 'b'),
      pregunta([10, 20, 30], 'a'),
      pregunta([10, 20, 30], 'c'),
    ]);
    expect(medida.proporcionIntermedia).toBe(0.5);
  });

  it('un empate con la más corta o con la más larga no cuenta como «intermedia»', () => {
    expect(medirPistas([pregunta([10, 10, 30], 'a'), pregunta([10, 30, 30], 'b')]).proporcionIntermedia).toBe(0);
  });

  it('la intermedia solo mide las preguntas de tres opciones', () => {
    const medida = medirPistas([pregunta([10, 20, 30], 'b'), pregunta([10, 20, 30, 40], 'b')]);
    expect(medida.proporcionIntermedia).toBe(1);
    expect(correctaEsLaIntermedia(pregunta([10, 20, 30, 40], 'b'))).toBe(false);
  });

  it('los umbrales son los acordados', () => {
    expect(UMBRALES_PISTAS).toEqual({
      proporcionMasLarga: 0.4,
      proporcionMasCorta: 0.4,
      proporcionIntermedia: 0.5,
      mediaLargoRelativo: 1.15,
      repartoClaveMax: 0.5,
    });
  });
});

describe('medirAtajos', () => {
  it('cuenta los aciertos del truco solo entre las preguntas que lo declaran', () => {
    const declaradas = Array.from({ length: 15 }, (_, i) => ({ clave: 'a', atajos: { amable: i < 5 ? 'a' : 'b' } }));
    const medida = medirAtajos([...declaradas, { clave: 'a' }]);
    expect(medida.amable).toMatchObject({ declaradas: 15, aciertos: 5 });
    expect(medida.amable.proporcion).toBeCloseTo(1 / 3);
    expect(medida.precisa).toEqual({ declaradas: 0, aciertos: 0, proporcion: 0 });
  });
});
