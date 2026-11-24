import { describe, expect, it } from 'vitest';
import { crearPlanificador, tarjetasPendientes, NOTAS } from '../../src/lib/repaso';
import type { RegistroTarjeta } from '../../src/lib/progreso';

const ahora = new Date('2026-11-20T15:00:00Z');

function registro(vence: string, primerRepaso: string): RegistroTarjeta {
  return { estado: { dueAt: new Date(vence) }, primerRepaso };
}

describe('planificador FSRS', () => {
  it('programa más lejos cuanto mejor se recuerda', async () => {
    const p = await crearPlanificador();
    const bien = p.calificar(undefined, 'bien', ahora);
    expect(bien.estado.dueAt.getTime()).toBeGreaterThan(ahora.getTime());
    expect(bien.primerRepaso).toBe('2026-11-20');
    expect(p.calificar(undefined, 'otra-vez', ahora).estado.dueAt.getTime()).toBeLessThan(
      bien.estado.dueAt.getTime()
    );
    expect(p.calificar(undefined, 'facil', ahora).estado.dueAt.getTime()).toBeGreaterThan(
      bien.estado.dueAt.getTime()
    );
  });

  it('conserva el primer repaso en repasos posteriores', async () => {
    const p = await crearPlanificador();
    const bien = p.calificar(undefined, 'bien', ahora);
    expect(p.calificar(bien, 'bien', new Date('2026-11-25T15:00:00Z')).primerRepaso).toBe(
      '2026-11-20'
    );
  });

  it('no lanza con un registro dañado', async () => {
    const p = await crearPlanificador();
    const dañado: RegistroTarjeta = { estado: { dueAt: ahora }, primerRepaso: '2026-11-01' };
    expect(() => p.calificar(dañado, 'bien', ahora)).not.toThrow();
    // Solo la rama de reinicio (newCard) fija el primer repaso en el día actual.
    const reiniciado = p.calificar(dañado, 'bien', ahora);
    expect(reiniciado.primerRepaso).toBe('2026-11-20');
    expect(reiniciado.estado.reps).toBe(1);
  });

  it('expone las cuatro notas en español', () => {
    expect(NOTAS.map((n) => n.texto)).toEqual(['Otra vez', 'Difícil', 'Bien', 'Fácil']);
  });
});

describe('tarjetasPendientes', () => {
  const regs = {
    v1: registro('2026-11-19T10:00:00Z', '2026-11-10'),
    v2: registro('2026-11-18T10:00:00Z', '2026-11-10'),
    f1: registro('2026-12-01T10:00:00Z', '2026-11-10'),
  };
  const hoy2 = {
    h1: registro('2026-11-25T10:00:00Z', '2026-11-20'),
    h2: registro('2026-11-25T10:00:00Z', '2026-11-20'),
  };

  it('primero las vencidas y luego las nuevas hasta el cupo', () => {
    expect(tarjetasPendientes(['v1', 'v2', 'f1', 'n1', 'n2', 'n3'], regs, ahora, 2)).toEqual([
      'v2',
      'v1',
      'n1',
      'n2',
    ]);
  });

  it('ignora registros de tarjetas eliminadas', () => {
    expect(tarjetasPendientes(['v1'], { ...regs, borrada: regs.v1 }, ahora, 0)).toEqual(['v1']);
  });

  it('cuenta las nuevas de hoy con el día de Colombia', () => {
    expect(
      tarjetasPendientes(['h1', 'h2', 'n1'], hoy2, new Date('2026-11-21T03:00:00Z'), 2)
    ).toEqual([]);
    expect(
      tarjetasPendientes(['h1', 'h2', 'n1'], hoy2, new Date('2026-11-21T05:00:00Z'), 2)
    ).toEqual(['n1']);
  });

  it('desempata las vencidas por id', () => {
    const r = {
      b: registro('2026-11-18T10:00:00Z', '2026-11-10'),
      a: registro('2026-11-18T10:00:00Z', '2026-11-10'),
    };
    expect(tarjetasPendientes(['b', 'a'], r, ahora, 0)).toEqual(['a', 'b']);
  });
});
