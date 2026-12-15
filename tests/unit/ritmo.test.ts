import { describe, expect, it } from 'vitest';
import { calcularRitmo, textoRitmo } from '../../src/lib/ritmo';
import type { Intento } from '../../src/lib/progreso';
import type { ComponentePractica } from '../../src/lib/esquemas';

const REGLAS = { ventana: 20, minimo: 5 };

function i(
  n: number,
  duracionMs: number | undefined,
  componente: ComponentePractica = 'razonamiento-cuantitativo'
): Intento {
  return {
    preguntaId: `p${n}`,
    componente,
    opcion: 'a',
    correcta: true,
    fecha: '2026-11-20',
    instante: n,
    modo: 'practica',
    ...(duracionMs === undefined ? {} : { duracionMs }),
  };
}

const minutos = (m: number) => m * 60_000;

describe('calcularRitmo', () => {
  it('5 intentos de 3 minutos dan 3', () => {
    const r = calcularRitmo([1, 2, 3, 4, 5].map((n) => i(n, minutos(3))), REGLAS);
    expect(r['razonamiento-cuantitativo']).toEqual({ estado: 'con-datos', minutosPorPregunta: 3, mediciones: 5 });
  });

  it('con menos mediciones que el mínimo no hay datos', () => {
    const r = calcularRitmo([1, 2, 3, 4].map((n) => i(n, minutos(3))), REGLAS);
    expect(r['razonamiento-cuantitativo']).toEqual({ estado: 'sin-datos', mediciones: 4 });
  });

  it('un intento abandonado de 40 minutos se descarta', () => {
    const cinco = [1, 2, 3, 4, 5].map((n) => i(n, minutos(2)));
    const r = calcularRitmo([...cinco, i(6, minutos(40))], REGLAS);
    expect(r['razonamiento-cuantitativo']).toEqual({ estado: 'con-datos', minutosPorPregunta: 2, mediciones: 5 });
    const cuatro = calcularRitmo([...cinco.slice(0, 4), i(6, minutos(40))], REGLAS);
    expect(cuatro['razonamiento-cuantitativo']).toEqual({ estado: 'sin-datos', mediciones: 4 });
  });

  it('los intentos sin duracionMs no cuentan', () => {
    const r = calcularRitmo([...[1, 2, 3, 4].map((n) => i(n, minutos(3))), i(5, undefined), i(6, undefined)], REGLAS);
    expect(r['razonamiento-cuantitativo']).toEqual({ estado: 'sin-datos', mediciones: 4 });
  });

  it('solo cuentan los últimos `ventana` por instante', () => {
    const viejos = [1, 2, 3].map((n) => i(n, minutos(10)));
    const recientes = [4, 5, 6, 7, 8].map((n) => i(n, minutos(1)));
    const r = calcularRitmo([...recientes, ...viejos], { ventana: 5, minimo: 5 });
    expect(r['razonamiento-cuantitativo']).toEqual({ estado: 'con-datos', minutosPorPregunta: 1, mediciones: 5 });
  });

  it('redondea a un decimal y separa por componente', () => {
    const lista = [1, 2, 3, 4, 5].map((n) => i(n, 188_000));
    const r = calcularRitmo([...lista, i(9, minutos(9), 'pedagogico')], REGLAS);
    expect(r['razonamiento-cuantitativo']).toMatchObject({ estado: 'con-datos', minutosPorPregunta: 3.1 });
    expect(r.pedagogico).toEqual({ estado: 'sin-datos', mediciones: 1 });
  });
});

describe('textoRitmo', () => {
  it('muestra el ritmo con coma decimal y la meta', () => {
    expect(
      textoRitmo('Razonamiento cuantitativo', { estado: 'con-datos', minutosPorPregunta: 3.14, mediciones: 6 }, 2)
    ).toBe('Razonamiento cuantitativo: 3,1 min por pregunta · meta 2');
  });

  it('un ritmo entero no lleva decimales', () => {
    expect(textoRitmo('X', { estado: 'con-datos', minutosPorPregunta: 3, mediciones: 6 }, 2)).toBe(
      'X: 3 min por pregunta · meta 2'
    );
  });

  it('sin datos lo dice', () => {
    expect(textoRitmo('Razonamiento cuantitativo', { estado: 'sin-datos', mediciones: 2 }, 2)).toBe(
      'Razonamiento cuantitativo: aún no hay tiempos suficientes'
    );
  });
});
