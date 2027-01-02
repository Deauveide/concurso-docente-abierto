import { describe, expect, it } from 'vitest';
import type { LeccionPublica, PreguntaPublica } from '../../src/lib/banco';
import { agruparLecciones, contarPorRepasar, leccionDeFalladas } from '../../src/lib/lecciones';
import { calcularMemoria } from '../../src/lib/memoria';
import type { Intento } from '../../src/lib/progreso';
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

describe('agruparLecciones', () => {
  const leccion = (id: string, componente: string, orden: number) => ({ id: `aprende/${id}`, data: { componente, orden } });

  it('pone primero la prueba y sigue el orden de los componentes, sin grupos vacíos', () => {
    const grupos = agruparLecciones([
      leccion('competencias-blandas/que-evalua', 'competencias-blandas', 3),
      leccion('lectura-critica/que-evalua', 'lectura-critica', 1),
      leccion('prueba-escrita', 'general', 9),
    ]);
    expect(grupos.map((g) => g.componente)).toEqual([null, 'lectura-critica', 'competencias-blandas']);
    expect(grupos[0].lecciones.map((l) => l.id)).toEqual(['aprende/prueba-escrita']);
  });

  it('dentro de un grupo va «qué evalúa», y después por orden y por id', () => {
    const [grupo] = agruparLecciones([
      leccion('pedagogico/b', 'pedagogico', 2),
      leccion('pedagogico/a', 'pedagogico', 2),
      leccion('pedagogico/z', 'pedagogico', 1),
      leccion('pedagogico/que-evalua', 'pedagogico', 4),
    ]);
    expect(grupo.lecciones.map((l) => l.id.split('/').pop())).toEqual(['que-evalua', 'z', 'a', 'b']);
  });
});

describe('contarPorRepasar', () => {
  it('suma las falladas y las vencidas; no las nuevas ni las que están al día', () => {
    const preguntas = ['fallada', 'vencida', 'al-dia', 'nueva'].map((n) => crearPregunta(`pedagogico/${n}`, 'pedagogico'));
    const intento = (slug: string, correcta: boolean, fecha: string): Intento => ({
      preguntaId: `pedagogico/${slug}`,
      componente: 'pedagogico',
      opcion: 'a',
      correcta,
      fecha,
      instante: Date.parse(`${fecha}T12:00:00-05:00`),
      modo: 'practica',
    });
    const memoria = calcularMemoria(
      [intento('fallada', false, '2027-01-10'), intento('vencida', true, '2027-01-01'), intento('al-dia', true, '2027-01-10')],
      '2027-01-10'
    );
    expect(contarPorRepasar(preguntas, memoria)).toBe(2);
    expect(contarPorRepasar(preguntas, new Map())).toBe(0);
  });
});
