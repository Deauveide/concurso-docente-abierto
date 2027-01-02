import { describe, expect, it } from 'vitest';
import type { LeccionPublica, PreguntaPublica } from '../../src/lib/banco';
import { leccionDeFalladas } from '../../src/lib/lecciones';
import { crearPregunta } from './datos/preguntas';

const A: LeccionPublica = { id: 'aprende/pedagogico/a', titulo: 'A' };
const B: LeccionPublica = { id: 'aprende/pedagogico/b', titulo: 'B' };
const falladas = (...lecciones: (LeccionPublica | null)[]): PreguntaPublica[] =>
  lecciones.map((leccion, i) => ({ ...crearPregunta(`pedagogico/p${i}`, 'pedagogico'), leccion }));

describe('leccionDeFalladas', () => {
  it('es la que explica más de las falladas, aunque la mayoría no tenga lección', () => {
    expect(leccionDeFalladas(falladas(A, B, B))).toEqual(B);
    expect(leccionDeFalladas(falladas(null, null, A))).toEqual(A);
  });

  it('en empate, la primera por id', () => {
    expect(leccionDeFalladas(falladas(B, A))).toEqual(A);
  });

  it('es null sin falladas, sin lección o con un banco anterior, que no trae el campo', () => {
    expect(leccionDeFalladas([])).toBeNull();
    expect(leccionDeFalladas(falladas(null))).toBeNull();
    const { leccion: _, ...vieja } = crearPregunta('pedagogico/vieja', 'pedagogico');
    expect(leccionDeFalladas([vieja as PreguntaPublica])).toBeNull();
  });
});
