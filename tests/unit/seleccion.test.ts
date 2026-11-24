import { describe, expect, it } from 'vitest';
import { crearAzar } from '../../src/lib/azar';
import type { BancoComponente, PreguntaPublica } from '../../src/lib/banco';
import {
  agruparEnUnidades,
  ordenarParaPractica,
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
