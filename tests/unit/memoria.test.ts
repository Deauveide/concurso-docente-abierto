import { describe, expect, it } from 'vitest';
import { calcularMemoria, estaVencida, memoriaDe } from '../../src/lib/memoria';
import type { Intento } from '../../src/lib/progreso';

const ID = 'lectura-critica/p1';
const r = (fecha: string, correcta: boolean, extra: Partial<Intento> = {}): Intento => ({
  preguntaId: ID,
  componente: 'lectura-critica',
  opcion: 'a',
  correcta,
  fecha,
  instante: Date.parse(`${fecha}T12:00:00-05:00`),
  modo: 'practica',
  ...extra,
});
const el = (hoy: string, ...intentos: Intento[]) => memoriaDe(calcularMemoria(intentos, hoy), ID);

describe('calcularMemoria', () => {
  it('sin intentos es nueva', () => expect(el('2027-01-01')).toEqual({ estado: 'nueva' }));

  it.each([
    ['nueva y acierta: escalón 2, vuelve en 3 días', '2027-01-04', [r('2027-01-01', true)], { estado: 'repaso', escalon: 2, atraso: 0 }],
    ['nueva y falla', '2027-01-01', [r('2027-01-01', false)], { estado: 'fallada' }],
    ['fallada y vuelve a fallar', '2027-01-02', [r('2027-01-01', false), r('2027-01-02', false)], { estado: 'fallada' }],
    ['en repaso y falla', '2027-01-02', [r('2027-01-01', true), r('2027-01-02', false)], { estado: 'fallada' }],
    ['fallada y acierta: escalón 1, vuelve mañana', '2027-01-03', [r('2027-01-01', false), r('2027-01-02', true)], { estado: 'repaso', escalon: 1, atraso: 0 }],
    ['vencida y acierta: sube', '2027-01-14', [r('2027-01-01', true), r('2027-01-04', true)], { estado: 'repaso', escalon: 3, atraso: 0 }],
    ['sin vencer y acierta: mismo escalón, desde hoy', '2027-01-05', [r('2027-01-01', true), r('2027-01-02', true)], { estado: 'repaso', escalon: 2, atraso: 0 }],
  ])('%s', (_caso, hoy, intentos, esperado) => expect(el(hoy, ...intentos)).toMatchObject(esperado));

  it('no pasa del escalón 5', () => {
    const fechas = ['2027-01-01', '2027-01-04', '2027-01-14', '2027-02-13', '2027-04-14'];
    expect(el('2027-06-13', ...fechas.map((f) => r(f, true)))).toMatchObject({ escalon: 5, atraso: 0 });
  });

  it('cuentan todos los modos y no importa el orden de la lista', () => {
    const intentos = [r('2027-01-02', true, { modo: 'simulacro' }), r('2027-01-01', false, { modo: 'diagnostico' })];
    expect(el('2027-01-03', ...intentos)).toMatchObject({ estado: 'repaso', escalon: 1, atraso: 0 });
  });

  it('guarda el instante de la última respuesta', () => {
    const ultima = r('2027-01-02', false);
    expect(el('2027-01-02', r('2027-01-01', false), ultima)).toEqual({ estado: 'fallada', instante: ultima.instante });
  });

  it('una fecha futura no esconde la pregunta ni la deja fallada para siempre', () => {
    expect(estaVencida(el('2027-01-10', r('2028-01-01', true)))).toBe(true);
    expect(el('2027-01-10', r('2028-01-01', false), r('2027-01-10', true))).toMatchObject({ estado: 'repaso', escalon: 1 });
  });

  it('5.000 intentos en menos de 100 ms', () => {
    const muchos = Array.from({ length: 5000 }, (_, i) =>
      r('2026-12-01', i % 3 !== 0, { preguntaId: `p${i % 181}`, instante: i })
    );
    const t0 = performance.now();
    calcularMemoria(muchos, '2027-01-01');
    expect(performance.now() - t0).toBeLessThan(100);
  });
});

describe('estaVencida', () => {
  it('solo una pregunta en repaso a la que ya le toca', () => {
    expect(estaVencida({ estado: 'repaso', escalon: 1, atraso: 0, instante: 1 })).toBe(true);
    expect(estaVencida({ estado: 'repaso', escalon: 1, atraso: -1, instante: 1 })).toBe(false);
    expect(estaVencida({ estado: 'fallada', instante: 1 })).toBe(false);
    expect(estaVencida({ estado: 'nueva' })).toBe(false);
  });
});
