import { describe, expect, it } from 'vitest';
import { borrarRonda, cargarRonda, claveRonda, guardarRonda, type RondaGuardada } from '../../src/lib/ronda-guardada';

const ronda: RondaGuardada = {
  id: 'practica-1',
  semilla: 42,
  preguntas: ['a', 'b', 'c', 'd'],
  respuestas: { a: '1', b: '2' },
  indice: 2,
  tamano: 10,
  contexto: 'rural',
};
const TODAS_VIGENTES = () => true;

function almacenFalso(inicial: Record<string, string> = {}) {
  const mapa = new Map(Object.entries(inicial));
  return {
    mapa,
    getItem: (k: string) => mapa.get(k) ?? null,
    setItem: (k: string, v: string) => void mapa.set(k, v),
    removeItem: (k: string) => void mapa.delete(k),
  };
}
const con = (valor: unknown) => almacenFalso({ [claveRonda('pedagogico')]: JSON.stringify(valor) });

describe('ronda guardada', () => {
  it('usa una clave por componente y otra para los errores', () => {
    expect(claveRonda('pedagogico')).toBe('cd:ronda-pedagogico:v1');
    expect(claveRonda('errores')).toBe('cd:ronda-errores:v1');
  });

  it('guarda y carga la misma ronda', () => {
    const ls = almacenFalso();
    guardarRonda(ls, 'pedagogico', ronda);
    expect(cargarRonda(ls, 'pedagogico', TODAS_VIGENTES)).toEqual(ronda);
    expect(cargarRonda(ls, 'errores', TODAS_VIGENTES)).toBeNull();
    const todas: RondaGuardada = { ...ronda, tamano: 'todas', contexto: null };
    guardarRonda(ls, 'errores', todas);
    expect(cargarRonda(ls, 'errores', TODAS_VIGENTES)).toEqual(todas);
  });

  it('quita las retiradas y conserva el lugar', () => {
    expect(cargarRonda(con(ronda), 'pedagogico', (id) => id !== 'b')).toMatchObject({
      preguntas: ['a', 'c', 'd'],
      respuestas: { a: '1' },
      indice: 1,
    });
  });

  it('si la actual se retiró, queda en la que sigue o en la última', () => {
    expect(cargarRonda(con(ronda), 'pedagogico', (id) => id !== 'c')).toMatchObject({ preguntas: ['a', 'b', 'd'], indice: 2 });
    const enLaUltima = { ...ronda, indice: 3 };
    expect(cargarRonda(con(enLaUltima), 'pedagogico', (id) => id !== 'd')).toMatchObject({ preguntas: ['a', 'b', 'c'], indice: 2 });
  });

  it('pregunta por cada una diciendo si ya se respondió', () => {
    const vistas: [string, boolean][] = [];
    cargarRonda(con(ronda), 'pedagogico', (id, respondida) => {
      vistas.push([id, respondida]);
      return true;
    });
    expect(vistas).toEqual([['a', true], ['b', true], ['c', false], ['d', false]]);
  });

  it('si no queda ninguna, no hay ronda', () => {
    expect(cargarRonda(con(ronda), 'pedagogico', () => false)).toBeNull();
  });

  it('con datos dañados no hay ronda', () => {
    const clave = claveRonda('pedagogico');
    for (const crudo of [
      '{',
      '[]',
      JSON.stringify({ ...ronda, indice: -1 }),
      JSON.stringify({ ...ronda, id: undefined }),
      JSON.stringify({ ...ronda, tamano: 0 }),
      JSON.stringify({ ...ronda, contexto: 'inventado' }),
    ]) {
      expect(cargarRonda(almacenFalso({ [clave]: crudo }), 'pedagogico', TODAS_VIGENTES), crudo).toBeNull();
    }
  });

  it('borra solo la suya', () => {
    const ls = con(ronda);
    guardarRonda(ls, 'errores', ronda);
    borrarRonda(ls, 'pedagogico');
    expect([...ls.mapa.keys()]).toEqual([claveRonda('errores')]);
  });

  it('no lanza con el almacén bloqueado o lleno', () => {
    const lanza = () => {
      throw new DOMException('bloqueado', 'SecurityError');
    };
    expect(cargarRonda({ getItem: lanza }, 'pedagogico', TODAS_VIGENTES)).toBeNull();
    expect(() => guardarRonda({ setItem: lanza }, 'pedagogico', ronda)).not.toThrow();
    expect(() => borrarRonda({ removeItem: lanza }, 'pedagogico')).not.toThrow();
  });
});
