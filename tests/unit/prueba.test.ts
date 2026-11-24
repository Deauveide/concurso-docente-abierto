import { describe, expect, it } from 'vitest';
import { bancoPara } from '../e2e/datos/banco-prueba';
import {
  calificarPrueba,
  duracionMinutos,
  formatearReloj,
  tiempoRestante,
} from '../../src/lib/prueba';

// Claves del banco de prueba: rio-1 → a, rio-2 → b, suelta-1 → b.
const lc = bancoPara('lectura-critica').preguntas;
const rc = bancoPara('razonamiento-cuantitativo').preguntas;
const cuatro = [...lc, rc[0]];
const tres = lc;

describe('calificarPrueba', () => {
  it('sin pesos, el puntaje es el porcentaje de aciertos', () => {
    const tresBien = {
      'lectura-critica/rio-1': 'a',
      'lectura-critica/rio-2': 'b',
      'lectura-critica/suelta-1': 'b',
      'razonamiento-cuantitativo/rio-1': 'c',
    };
    expect(calificarPrueba(cuatro, tresBien, null).puntaje).toBe(75);
  });

  it('las preguntas sin responder cuentan como incorrectas', () => {
    const dosBienUnaMalUnaSinResponder = {
      'lectura-critica/rio-1': 'a',
      'lectura-critica/rio-2': 'b',
      'lectura-critica/suelta-1': 'a',
    };
    expect(calificarPrueba(cuatro, dosBienUnaMalUnaSinResponder, null)).toMatchObject({
      correctas: 2,
      respondidas: 3,
      total: 4,
      puntaje: 50,
    });
  });

  it('con pesos promedia los porcentajes de los componentes presentes', () => {
    const unaLcBienDosRcUnaBien = [lc[0], rc[0], rc[1]];
    const r = {
      'lectura-critica/rio-1': 'a',
      'razonamiento-cuantitativo/rio-1': 'a',
      'razonamiento-cuantitativo/rio-2': 'c',
    };
    expect(
      calificarPrueba(unaLcBienDosRcUnaBien, r, {
        'lectura-critica': 20,
        'razonamiento-cuantitativo': 80,
      }).puntaje
    ).toBe(60);
  });

  it('trunca a dos decimales', () => {
    const dosBien = { 'lectura-critica/rio-1': 'a', 'lectura-critica/rio-2': 'b' };
    expect(calificarPrueba(tres, dosBien, null).puntaje).toBe(66.66);
  });

  it('sin preguntas el puntaje es 0', () => {
    expect(calificarPrueba([], {}, null).puntaje).toBe(0);
  });

  it('da el resultado por componente en el orden en que aparecen', () => {
    const preguntas = [rc[0], lc[0], rc[1]];
    const r = { 'razonamiento-cuantitativo/rio-1': 'a', 'lectura-critica/rio-1': 'b' };
    expect(calificarPrueba(preguntas, r, null).porComponente).toEqual([
      { componente: 'razonamiento-cuantitativo', correctas: 1, respondidas: 1, total: 2, porcentaje: 50 },
      { componente: 'lectura-critica', correctas: 0, respondidas: 1, total: 1, porcentaje: 0 },
    ]);
  });
});

describe('tiempo de la prueba', () => {
  it('ajusta la duración', () => {
    expect(duracionMinutos(80, 'normal')).toBe(80);
    expect(duracionMinutos(80, 'adicional')).toBe(120);
    expect(duracionMinutos(75, 'adicional')).toBe(113);
    expect(duracionMinutos(80, 'sin-limite')).toBeNull();
  });

  it('calcula el tiempo restante sin bajar de 0', () => {
    expect(tiempoRestante(0, 80, 80 * 60_000 + 5)).toBe(0);
    expect(tiempoRestante(0, 80, 60_000)).toBe(79 * 60_000);
    expect(tiempoRestante(0, null, 1)).toBeNull();
  });

  it('formatea el reloj redondeando al segundo hacia arriba', () => {
    expect(formatearReloj(3_909_000)).toBe('1:05:09');
    expect(formatearReloj(309_000)).toBe('05:09');
    expect(formatearReloj(500)).toBe('00:01');
    expect(formatearReloj(0)).toBe('00:00');
  });
});
