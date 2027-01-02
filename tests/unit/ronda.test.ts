import { describe, expect, it } from 'vitest';
import { crearAzar } from '../../src/lib/azar';
import type { BancoComponente, PreguntaPublica } from '../../src/lib/banco';
import type { ComponentePractica, Contexto } from '../../src/lib/esquemas';
import type { MemoriaPregunta } from '../../src/lib/memoria';
import { armarRonda, armarRondaDeErrores, armarRondaDeLeccion, contarErrores, type TamanoRonda } from '../../src/lib/ronda';
import { ordenarParaPractica } from '../../src/lib/seleccion';
import { crearPregunta } from './datos/preguntas';

/** Una pregunta con su estado: `f3` fallada en el instante 3, `v5` vencida con atraso 5, `n` nueva, `d3` al día desde el instante 3. */
interface Pieza {
  id: string;
  caso: string | null;
  contextos: Contexto[];
  memoria: MemoriaPregunta;
}

function leer(signo: string): MemoriaPregunta {
  const n = Number(signo.slice(1));
  if (signo[0] === 'f') return { estado: 'fallada', instante: n };
  if (signo[0] === 'v') return { estado: 'repaso', escalon: 2, atraso: n, instante: 1000 - n };
  if (signo[0] === 'd') return { estado: 'repaso', escalon: 2, atraso: -1, instante: n };
  return { estado: 'nueva' };
}

const suelta = (signo: string, id = signo, contextos: Contexto[] = []): Pieza => ({
  id,
  caso: null,
  contextos,
  memoria: leer(signo),
});
const sueltas = (...signos: string[]) => signos.map((s) => suelta(s));
const nuevas = (cuantas: number, contextos: Contexto[] = []) =>
  Array.from({ length: cuantas }, (_, i) => suelta('n', `n${i + 1}`, contextos));
/** `caso('k', 'f1 d1')` son las preguntas `k1-f1` y `k2-d1`, del caso `k`. */
const caso = (k: string, signos: string): Pieza[] =>
  signos.split(' ').map((s, i) => ({ id: `${k}${i + 1}-${s}`, caso: k, contextos: [], memoria: leer(s) }));
const rango = (letra: string, hasta: number) => Array.from({ length: hasta }, (_, i) => `${letra}${i + 1}`);

function armar(piezas: Pieza[], componente: ComponentePractica = 'pedagogico') {
  const banco: BancoComponente = {
    componente,
    area: null,
    preguntas: piezas.map((p) => crearPregunta(`${componente}/${p.id}`, componente, p.caso, p.contextos)),
    casos: {},
  };
  const memoria = new Map(piezas.map((p) => [`${componente}/${p.id}`, p.memoria] as const));
  return { banco, memoria };
}

const ids = (preguntas: readonly PreguntaPublica[]) => preguntas.map((p) => p.id);
const cortos = (preguntas: readonly PreguntaPublica[]) => ids(preguntas).map((id) => id.split('/')[1]);

function ronda(piezas: Pieza[], tamano: TamanoRonda, semilla = 1, contexto?: Contexto): string[] {
  return cortos(armarRonda({ ...armar(piezas), tamano, contexto, azar: crearAzar(semilla) }));
}
const conjunto = (lista: readonly string[]) => [...lista].sort();
const deNuevas = (lista: readonly string[]) => lista.filter((id) => /^n\d/.test(id));
const SEMILLAS = Array.from({ length: 50 }, (_, i) => i + 1);

describe('armarRondaDeLeccion', () => {
  const leccion = (piezas: Pieza[], semilla = 1, cuantas = 3): string[] => {
    const { banco, memoria } = armar(piezas);
    return cortos(armarRondaDeLeccion({ preguntas: banco.preguntas, memoria, cuantas, azar: crearAzar(semilla) }));
  };

  it('una fallada entra aunque su caso tenga más preguntas de las que caben', () => {
    for (const s of SEMILLAS) expect(leccion(caso('k', 'd1 d2 f3 d4 d5'), s)).toContain('k3-f3');
  });

  it('primero las falladas más antiguas, luego las vencidas más atrasadas', () => {
    expect(conjunto(leccion(sueltas('f4', 'f2', 'f1', 'f3', 'v9')))).toEqual(['f1', 'f2', 'f3']);
    expect(conjunto(leccion([...sueltas('d1', 'v2', 'f1', 'v9'), ...nuevas(3)]))).toEqual(['f1', 'v2', 'v9']);
  });

  it('con todas al día siguen saliendo tres, las que llevan más sin verse', () => {
    expect(conjunto(leccion(sueltas('d4', 'd1', 'd3', 'd2')))).toEqual(['d1', 'd2', 'd3']);
  });

  it('con menos preguntas de las pedidas salen las que hay', () => {
    expect(leccion(sueltas('f1', 'd1'))).toHaveLength(2);
    expect(leccion([])).toEqual([]);
  });

  it('las nuevas salen de un mismo caso si alguno alcanza, y no siempre del mismo', () => {
    const piezas = [suelta('n', 'n1'), ...caso('k', 'n n n'), ...caso('m', 'n n n n'), ...caso('p', 'n n')];
    const vistos = new Set(
      SEMILLAS.map((s) => {
        const letras = new Set(leccion(piezas, s).map((id) => id[0]));
        expect([...letras]).toHaveLength(1);
        return [...letras][0];
      })
    );
    expect(conjunto([...vistos])).toEqual(['k', 'm']);
  });

  it('las preguntas de un caso salen juntas y en su orden', () => {
    expect(leccion([...caso('k', 'f3 d9 f1'), suelta('f2')])).toEqual(['k1-f3', 'k3-f1', 'f2']);
  });
});

describe('armarRonda', () => {
  it('la mitad son falladas, las más antiguas', () => {
    const r = ronda([...sueltas(...rango('f', 8)), ...nuevas(12)], 10);
    expect(r).toHaveLength(10);
    expect(conjunto(r.filter((id) => id.startsWith('f')))).toEqual(rango('f', 5));
    expect(deNuevas(r)).toHaveLength(5);
  });

  it('las falladas van antes que las vencidas, y estas por atraso', () => {
    const r = ronda([...sueltas('f1', 'f2', 'v9', 'v2'), ...nuevas(10)], 5);
    expect(r).toHaveLength(5);
    expect(r).toEqual(expect.arrayContaining(['f1', 'f2', 'v9']));
    expect(deNuevas(r)).toHaveLength(2);
  });

  it('sin pendientes, todo es nuevo', () => {
    const r = ronda(nuevas(12), 5);
    expect(new Set(r).size).toBe(5);
    expect(deNuevas(r)).toHaveLength(5);
  });

  it('sin nuevas, sigue con las demás pendientes', () => {
    expect(conjunto(ronda(sueltas(...rango('f', 8)), 5))).toEqual(rango('f', 5));
  });

  it('de un caso entra solo lo pendiente', () => {
    const r = ronda([...caso('k', 'f1 d1 d1 d1'), ...nuevas(10)], 5);
    expect(r.filter((id) => id.startsWith('k'))).toEqual(['k1-f1']);
    expect(deNuevas(r)).toHaveLength(4);
  });

  it('un caso al día entra completo, en el orden del banco', () => {
    expect(ronda(caso('k', 'd1 d1 d1'), 5)).toEqual(['k1-d1', 'k2-d1', 'k3-d1']);
  });

  it('la primera fallada entra aunque su caso pase de la mitad', () => {
    const r = ronda([...caso('k', 'f1 f1 f1 f1'), ...nuevas(10)], 5);
    expect(r.filter((id) => id.startsWith('k'))).toEqual(['k1-f1', 'k2-f1', 'k3-f1', 'k4-f1']);
    expect(deNuevas(r)).toHaveLength(1);
  });

  it('la unidad que no cabe se salta', () => {
    for (const s of SEMILLAS) {
      const r = ronda([...caso('k', 'n n n'), ...caso('m', 'n n n'), ...nuevas(2)], 5, s);
      expect(r, `semilla ${s}`).toHaveLength(5);
      expect(new Set(r.filter((id) => /^[km]/.test(id)).map((id) => id[0])).size, `semilla ${s}`).toBe(1);
    }
  });

  it('todo al día: salen las que llevan más sin verse', () => {
    expect(conjunto(ronda(sueltas(...rango('d', 12)), 5))).toEqual(rango('d', 5));
  });

  it('la recién acertada no vuelve si hay otras', () => {
    for (const s of SEMILLAS) {
      const r = ronda([...sueltas('d99'), ...nuevas(19)], 10, s);
      expect(r, `semilla ${s}`).toHaveLength(10);
      expect(r, `semilla ${s}`).not.toContain('d99');
    }
  });

  it('con un banco menor que el tamaño salen todas', () => {
    expect(conjunto(ronda(nuevas(3), 10))).toEqual(['n1', 'n2', 'n3']);
  });

  it('«Todas» es la ronda de antes', () => {
    const piezas = [...sueltas('f1', 'v2', 'd3'), ...caso('k', 'f1 d1 n'), ...nuevas(4)];
    const { banco } = armar(piezas);
    expect(ronda(piezas, 'todas', 7)).toEqual(cortos(ordenarParaPractica(banco, crearAzar(7))));
  });

  it('el contexto filtra antes que todo', () => {
    const r = ronda([suelta('f1', 'f1', ['urbano']), ...nuevas(6, ['rural'])], 5, 1, 'rural');
    expect(r).toHaveLength(5);
    expect(deNuevas(r)).toHaveLength(5);
  });

  it('baraja el orden de las unidades, pero no el de un caso', () => {
    const piezas = [...caso('k', 'n n n'), ...nuevas(2)];
    const ordenes = new Set(SEMILLAS.map((s) => ronda(piezas, 5, s).join(' ')));
    expect(ordenes.size).toBeGreaterThan(1);
    for (const o of ordenes) expect(o).toContain('k1-n k2-n k3-n');
  });
});

describe('ronda de errores', () => {
  const pedagogico = armar([suelta('f3'), { ...suelta('f1'), caso: 'k' }, { ...suelta('d1'), caso: 'k' }]);
  const lectura = armar([suelta('f2')], 'lectura-critica');
  const bancos = [pedagogico.banco, lectura.banco];
  const memoria = new Map<string, MemoriaPregunta>([
    ...pedagogico.memoria,
    ...lectura.memoria,
    ['pedagogico/retirada', { estado: 'fallada', instante: 0 }],
  ]);

  it('trae solo las falladas vigentes, la más antigua primero', () => {
    expect(ids(armarRondaDeErrores(bancos, memoria, null))).toEqual(['pedagogico/f1', 'lectura-critica/f2', 'pedagogico/f3']);
    expect(ids(armarRondaDeErrores(bancos, memoria, 'pedagogico'))).toEqual(['pedagogico/f1', 'pedagogico/f3']);
  });

  it('cuenta las falladas vigentes de cada componente', () => {
    expect(contarErrores(bancos, memoria)).toMatchObject({ pedagogico: 2, 'lectura-critica': 1, disciplinar: 0 });
  });

  it('las de un mismo caso falladas a la vez salen juntas', () => {
    const { banco, memoria: m } = armar([
      { ...suelta('f1', 'a'), caso: 'k' },
      suelta('f1', 'b'),
      { ...suelta('f1', 'c'), caso: 'k' },
    ]);
    expect(cortos(armarRondaDeErrores([banco], m, null))).toEqual(['a', 'c', 'b']);
  });
});
