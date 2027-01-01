import { describe, expect, it } from 'vitest';
import { CONTENIDO, leerYaml } from '../contenido/leer-contenido';
import {
  AREA_ACTIVA,
  FORMATO_DIAGNOSTICO as FORMATO_DOCENTE,
  FORMATO_SIMULACRO as SIMULACRO_DOCENTE,
} from '../../concursos/docente-2026/entrenamiento';
import { crearAzar } from '../../src/lib/azar';
import type { BancoComponente, PreguntaPublica } from '../../src/lib/banco';
import {
  agruparEnUnidades,
  ordenarParaPractica,
  seleccionarDiagnostico,
  seleccionarPrueba,
} from '../../src/lib/seleccion';
import { crearPregunta } from './datos/preguntas';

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

  /** Un banco con un caso de tantas preguntas como diga cada número (1 es una suelta): `u0-0`, `u0-1`… */
  function bancoDe(...tamanos: number[]): BancoComponente {
    const preguntas = tamanos.flatMap((n, u) =>
      Array.from({ length: n }, (_, k) => crearPregunta(`u${u}-${k}`, 'lectura-critica', n > 1 ? `c${u}` : null))
    );
    return { componente: 'lectura-critica', area: 'comun', preguntas, casos: {} };
  }
  const unidadesDe = (ps: PreguntaPublica[]) => [...new Set(ps.map((p) => p.id.split('-')[0]))].sort();

  it('llena el cupo si alguna combinación de casos lo logra', () => {
    for (let s = 1; s <= 100; s++) {
      const sel = seleccionarPrueba([bancoDe(5, 5, 4, 4)], () => 8, crearAzar(s));
      expect(sel, `semilla ${s}`).toHaveLength(8);
      expect(unidadesDe(sel)).toEqual(['u2', 'u3']);
    }
  });

  it('entre conjuntos iguales prefiere lo no visto', () => {
    const banco = bancoDe(...Array.from({ length: 10 }, () => 1));
    const vistas = new Set(['u0-0', 'u1-0', 'u2-0', 'u3-0', 'u4-0']);
    for (let s = 1; s <= 50; s++) {
      expect(unidadesDe(seleccionarPrueba([banco], () => 5, crearAzar(s), vistas))).toEqual(['u5', 'u6', 'u7', 'u8', 'u9']);
    }
  });

  it('el total manda sobre lo no visto', () => {
    const vistas = new Set(['u0', 'u1'].flatMap((u) => [0, 1, 2, 3].map((k) => `${u}-${k}`)));
    for (let s = 1; s <= 50; s++) {
      expect(unidadesDe(seleccionarPrueba([bancoDe(4, 4, 3)], () => 8, crearAzar(s), vistas))).toEqual(['u0', 'u1']);
    }
  });

  it('con todo sin ver, el azar reparte las preguntas', () => {
    const banco = bancoDe(1, 1, 1, 1, 1, 1);
    const salieron = new Set<string>();
    for (let s = 1; s <= 50; s++) for (const u of unidadesDe(seleccionarPrueba([banco], () => 2, crearAzar(s)))) salieron.add(u);
    expect(salieron.size).toBe(6);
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

  it('se queda con lo que hay: el máximo alcanzable, no un rango', () => {
    // Un caso de 4 de nivel 3 y 2 sueltas de nivel 1: caben el caso y 2 sueltas = 6, o 2 sueltas = 2.
    const b = banco([
      conNivel('k1', 3, 'k'), conNivel('k2', 3, 'k'), conNivel('k3', 3, 'k'), conNivel('k4', 3, 'k'),
      conNivel('a1', 1), conNivel('a2', 1),
    ]);
    for (let s = 1; s <= 20; s++) {
      expect(seleccionarDiagnostico([b], FORMATO, crearAzar(s))).toHaveLength(6);
    }
  });

  it('un banco solo de casos llega al máximo (3 + 3 con casos de 3, 3 y 2)', () => {
    const b = banco([
      conNivel('x1', 1, 'x'), conNivel('x2', 1, 'x'), conNivel('x3', 2, 'x'),
      conNivel('y1', 2, 'y'), conNivel('y2', 3, 'y'), conNivel('y3', 3, 'y'),
      conNivel('z1', 1, 'z'), conNivel('z2', 2, 'z'),
    ]);
    for (let s = 1; s <= 100; s++) {
      const sel = seleccionarDiagnostico([b], FORMATO, crearAzar(s));
      expect(sel).toHaveLength(6);
      const casos = new Set(sel.map((p) => p.caso));
      expect(casos.has('z')).toBe(false);
    }
  });

  it('entre los óptimos prefiere el que más preguntas deja dentro de su cupo por nivel', () => {
    // Dos sueltas de nivel 3 (cupo 2) más 4 de nivel 1 (cupo 2): las 6 caben en total, pero el cupo
    // por nivel pide otra mezcla. Con 2 + 2 + 2 disponibles, el reparto exacto siempre gana.
    const b = banco([
      conNivel('a1', 1), conNivel('a2', 1), conNivel('a3', 1), conNivel('a4', 1),
      conNivel('b1', 2), conNivel('b2', 2),
      conNivel('c1', 3), conNivel('c2', 3), conNivel('c3', 3),
    ]);
    for (let s = 1; s <= 50; s++) {
      expect(porNivel(seleccionarDiagnostico([b], FORMATO, crearAzar(s)))).toEqual([2, 2, 2]);
    }
  });

  it('un caso de dificultad mixta se ordena por su media, sin partirse', () => {
    const b = banco([
      conNivel('k1', 1, 'k'), conNivel('k2', 3, 'k'), conNivel('k3', 3, 'k'),
      conNivel('a1', 2), conNivel('b1', 2), conNivel('c1', 1),
    ]);
    const sel = seleccionarDiagnostico([b], FORMATO, crearAzar(1)).map((p) => p.id);
    expect(sel).toHaveLength(6);
    // Medias: c1 = 1; a1 y b1 = 2; el caso k = 7/3. El caso queda al final, con sus tres juntas.
    expect(sel.slice(-3)).toEqual(['k1', 'k2', 'k3']);
    expect(sel[0]).toBe('c1');
  });

  describe('sobre el banco docente real', () => {
    const base = `${CONTENIDO}/preguntas`;
    const filas = leerYaml(base).map((r) => {
      const d = r.datos as { componente: string; area?: string; caso?: string; dificultad: 1 | 2 | 3 };
      return { id: r.id, ...d };
    });
    const componentes = [...new Set(filas.map((f) => f.componente))];

    function bancoReal(componente: string): BancoComponente {
      const propias = filas.filter(
        (f) => f.componente === componente && (f.area === undefined || f.area === AREA_ACTIVA)
      );
      return {
        componente: componente as BancoComponente['componente'],
        area: null,
        preguntas: propias.map((f) => ({
          ...crearPregunta(f.id, componente as PreguntaPublica['componente'], f.caso ?? null),
          dificultad: f.dificultad,
        })),
        casos: {},
      };
    }

    /** El máximo de preguntas que suman a lo más `tope` tomando casos completos (mochila exacta). */
    function maximo(b: BancoComponente, tope: number): number {
      const tamanos = agruparEnUnidades(b).map((u) => u.preguntas.length);
      let alcanzables = new Set<number>([0]);
      for (const t of tamanos) {
        for (const a of [...alcanzables]) if (a + t <= tope) alcanzables.add(a + t);
      }
      return Math.max(...alcanzables);
    }

    it('cubre los cinco componentes', () => {
      expect(componentes).toHaveLength(5);
    });

    it('el total de cada componente es siempre el máximo alcanzable', () => {
      for (const c of componentes) {
        const b = bancoReal(c);
        const tope = maximo(b, FORMATO_DOCENTE.preguntasPorComponente);
        for (let s = 1; s <= 200; s++) {
          const sel = seleccionarDiagnostico([b], FORMATO_DOCENTE, crearAzar(s));
          expect(sel, `${c}, semilla ${s}`).toHaveLength(tope);
        }
      }
    });

    it('el simulacro también llega siempre al máximo alcanzable', () => {
      for (const c of componentes) {
        const b = bancoReal(c);
        const cupo = SIMULACRO_DOCENTE.preguntasPorComponente[c as PreguntaPublica['componente']];
        const tope = maximo(b, cupo);
        for (let s = 1; s <= 200; s++) {
          expect(seleccionarPrueba([b], () => cupo, crearAzar(s)), `${c}, semilla ${s}`).toHaveLength(tope);
        }
      }
    });

    it('cada componente se resuelve en pocos milisegundos', () => {
      let peor = 0;
      for (const c of componentes) {
        const b = bancoReal(c);
        for (let s = 1; s <= 50; s++) {
          const t0 = performance.now();
          seleccionarDiagnostico([b], FORMATO_DOCENTE, crearAzar(s));
          peor = Math.max(peor, performance.now() - t0);
        }
      }
      console.log(`peor tiempo por componente: ${peor.toFixed(2)} ms`);
      expect(peor).toBeLessThan(50);
    });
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
