import { describe, expect, it } from 'vitest';
import { crearAzar } from '../../src/lib/azar';
import type { BancoComponente, PreguntaPublica } from '../../src/lib/banco';
import {
  agruparEnUnidades,
  ordenarParaPractica,
  seleccionarDiagnostico,
  seleccionarPrueba,
} from '../../src/lib/seleccion';

function crearPregunta(
  id: string,
  componente: PreguntaPublica['componente'],
  caso: string | null = null,
  contextos: PreguntaPublica['contextos'] = []
): PreguntaPublica {
  return {
    id,
    titulo: id,
    componente,
    caso,
    enunciado: 'Enunciado de prueba',
    opciones: [
      { id: 'a', texto: 'A', justificacion: 'Justificación A' },
      { id: 'b', texto: 'B', justificacion: 'Justificación B' },
      { id: 'c', texto: 'C', justificacion: 'Justificación C' },
    ],
    clave: 'a',
    dificultad: 1,
    ejes: [],
    contextos,
    fuentes: [],
    procedencia: { estado: 'borrador', elaborado_con: 'ia', verificado_en: null },
  };
}

const fixture: BancoComponente = {
  componente: 'lectura-critica',
  area: 'comun',
  preguntas: [
    crearPregunta('p1', 'lectura-critica', 'c1'),
    crearPregunta('p2', 'lectura-critica', 'c1'),
    crearPregunta('p3', 'lectura-critica', 'c1'),
    crearPregunta('p4', 'lectura-critica', 'c2'),
    crearPregunta('p5', 'lectura-critica', 'c2'),
    crearPregunta('p6', 'lectura-critica', null, ['rural']),
    crearPregunta('p7', 'lectura-critica', null, ['urbano']),
  ],
  casos: {
    c1: {
      id: 'c1',
      titulo: 'Caso 1',
      texto: 'Texto del caso 1',
      atribucion: null,
      contextos: ['rural'],
      fuentes: [],
      procedencia: { estado: 'borrador', elaborado_con: 'ia', verificado_en: null },
    },
    c2: {
      id: 'c2',
      titulo: 'Caso 2',
      texto: 'Texto del caso 2',
      atribucion: null,
      contextos: ['urbano'],
      fuentes: [],
      procedencia: { estado: 'borrador', elaborado_con: 'ia', verificado_en: null },
    },
  },
};

const fixtureA: BancoComponente = {
  componente: 'lectura-critica',
  area: 'comun',
  preguntas: [
    crearPregunta('a1', 'lectura-critica'),
    crearPregunta('a2', 'lectura-critica'),
  ],
  casos: {},
};

const fixtureB: BancoComponente = {
  componente: 'pedagogico',
  area: 'comun',
  preguntas: [
    crearPregunta('b1', 'pedagogico'),
    crearPregunta('b2', 'pedagogico'),
  ],
  casos: {},
};

describe('selección de preguntas', () => {
  it('agrupa en unidades por caso y preguntas sueltas', () => {
    expect(agruparEnUnidades(fixture).map((u) => u.preguntas.length)).toEqual([3, 2, 1, 1]);
  });

  it('selecciona preguntas respetando integridad de los casos', () => {
    for (let s = 1; s <= 50; s++) {
      const sel = seleccionarPrueba([fixture], () => 4, crearAzar(s)).map((p) => p.id);
      expect(sel.length).toBeLessThanOrEqual(4);
      const deC1 = sel.filter((id) => ['p1', 'p2', 'p3'].includes(id)).length;
      expect([0, 3]).toContain(deC1);
    }
  });

  it('ordena para práctica con o sin filtro de contexto', () => {
    expect(ordenarParaPractica(fixture, crearAzar(1))).toHaveLength(7);
    const rural = ordenarParaPractica(fixture, crearAzar(1), 'rural');
    expect(
      rural.every(
        (p) =>
          p.contextos.includes('rural') ||
          (p.caso ? fixture.casos[p.caso]?.contextos.includes('rural') : false)
      )
    ).toBe(true);
  });

  it('selecciona la cuota de cada componente en orden', () => {
    expect(
      seleccionarPrueba([fixtureA, fixtureB], () => 2, crearAzar(3)).map((p) => p.componente)
    ).toEqual(['lectura-critica', 'lectura-critica', 'pedagogico', 'pedagogico']);
  });
});

describe('seleccionarDiagnostico', () => {
  const FORMATO = { preguntasPorComponente: 6, porDificultad: { 1: 2, 2: 2, 3: 2 } as const };

  function conNivel(id: string, nivel: 1 | 2 | 3, caso: string | null = null): PreguntaPublica {
    return { ...crearPregunta(id, 'lectura-critica', caso), dificultad: nivel };
  }

  function banco(preguntas: PreguntaPublica[]): BancoComponente {
    return { componente: 'lectura-critica', area: 'comun', preguntas, casos: {} };
  }

  const porNivel = (sel: PreguntaPublica[]) =>
    [1, 2, 3].map((n) => sel.filter((p) => p.dificultad === n).length);

  it('sin porDificultad delega en seleccionarPrueba', () => {
    const esperado = seleccionarPrueba([fixture], () => 4, crearAzar(7)).map((p) => p.id);
    const sel = seleccionarDiagnostico([fixture], { preguntasPorComponente: 4 }, crearAzar(7));
    expect(sel.map((p) => p.id)).toEqual(esperado);
  });

  it('reparte por dificultad', () => {
    const b = banco([
      conNivel('a1', 1), conNivel('a2', 1), conNivel('a3', 1),
      conNivel('b1', 2), conNivel('b2', 2), conNivel('b3', 2),
      conNivel('c1', 3), conNivel('c2', 3), conNivel('c3', 3),
    ]);
    for (let s = 1; s <= 50; s++) {
      const sel = seleccionarDiagnostico([b], FORMATO, crearAzar(s));
      expect(sel).toHaveLength(6);
      expect(porNivel(sel)).toEqual([2, 2, 2]);
    }
  });

  it('un caso entra completo', () => {
    const b = banco([
      conNivel('k1', 1, 'k'), conNivel('k2', 2, 'k'), conNivel('k3', 3, 'k'),
      conNivel('a1', 1), conNivel('a2', 1), conNivel('a3', 1),
      conNivel('b1', 2), conNivel('b2', 2), conNivel('b3', 2),
      conNivel('c1', 3), conNivel('c2', 3), conNivel('c3', 3),
    ]);
    for (let s = 1; s <= 50; s++) {
      const sel = seleccionarDiagnostico([b], FORMATO, crearAzar(s));
      expect(sel.length).toBeLessThanOrEqual(6);
      const deK = sel.filter((p) => p.caso === 'k').map((p) => p.id);
      expect([0, 3]).toContain(deK.length);
      if (deK.length === 3) expect(deK).toEqual(['k1', 'k2', 'k3']);
    }
  });

  it('completa con otros niveles si falta uno', () => {
    const b = banco([
      conNivel('a1', 1), conNivel('a2', 1), conNivel('a3', 1),
      conNivel('b1', 2), conNivel('b2', 2), conNivel('b3', 2),
      conNivel('c1', 3),
    ]);
    for (let s = 1; s <= 50; s++) {
      const sel = seleccionarDiagnostico([b], FORMATO, crearAzar(s));
      expect(sel).toHaveLength(6);
      expect(porNivel(sel)[2]).toBe(1);
    }
  });

  it('nunca más de las que hay', () => {
    const b = banco([conNivel('a1', 1), conNivel('b1', 2), conNivel('c1', 3), conNivel('c2', 3)]);
    for (let s = 1; s <= 50; s++) {
      expect(seleccionarDiagnostico([b], FORMATO, crearAzar(s))).toHaveLength(4);
    }
  });

  it('se queda con lo que hay cuando los casos no dejan completar el total', () => {
    const b = banco([
      conNivel('k1', 3, 'k'), conNivel('k2', 3, 'k'), conNivel('k3', 3, 'k'), conNivel('k4', 3, 'k'),
      conNivel('a1', 1), conNivel('a2', 1),
    ]);
    for (let s = 1; s <= 20; s++) {
      const sel = seleccionarDiagnostico([b], FORMATO, crearAzar(s));
      expect(sel.length).toBeGreaterThanOrEqual(2);
      expect(sel.length).toBeLessThanOrEqual(6);
    }
  });

  it('ordena por componente y de fácil a difícil dentro de cada uno', () => {
    const b = banco([
      conNivel('a1', 1), conNivel('a2', 1), conNivel('b1', 2), conNivel('b2', 2),
      conNivel('c1', 3), conNivel('c2', 3),
    ]);
    const sel = seleccionarDiagnostico([b], FORMATO, crearAzar(3));
    expect(sel.map((p) => p.dificultad)).toEqual([1, 1, 2, 2, 3, 3]);
  });
});
