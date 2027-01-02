import { describe, expect, it } from 'vitest';
import { bancoPara } from '../e2e/datos/banco-prueba';
import {
  calificarPrueba,
  duracionMinutos,
  formatearReloj,
  minutosProporcionales,
  textoAciertos,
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

  it('da a una prueba más corta los minutos que le tocan', () => {
    expect(minutosProporcionales(80, 37, 40)).toBe(74);
    expect(minutosProporcionales(80, 15, 40)).toBe(30);
    expect(minutosProporcionales(54, 27, 27)).toBe(54);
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

describe('calificarPrueba por eje', () => {
  const pe = bancoPara('pedagogico').preguntas;
  const conEjes = (p: (typeof pe)[number], id: string, ejes: string[]) => ({ ...p, id, ejes });
  const evaluacion = ['evaluacion-del-aprendizaje'];

  it('marca para repaso un eje con menos de 2/3 de aciertos', () => {
    const dosDeEvaluacionUnaBien = [conEjes(pe[0], 'e1', evaluacion), conEjes(pe[0], 'e2', evaluacion)];
    const r = { e1: pe[0].clave, e2: 'z' };
    expect(calificarPrueba(dosDeEvaluacionUnaBien, r, null).porEje).toContainEqual(
      expect.objectContaining({
        componente: 'pedagogico',
        eje: 'evaluacion-del-aprendizaje',
        correctas: 1,
        total: 2,
        porcentaje: 50,
        repasar: true,
      })
    );
  });

  it('el eje lleva la lección que explica sus falladas y sin responder; con todo bien, ninguna', () => {
    const leccion = { id: 'aprende/pedagogico/evaluar', titulo: 'Evaluar' };
    const dos = ['e1', 'e2'].map((id) => ({ ...conEjes(pe[0], id, evaluacion), leccion }));
    const bien = { e1: pe[0].clave, e2: pe[0].clave };
    expect(calificarPrueba(dos, bien, null).porEje[0].leccion).toBeNull();
    expect(calificarPrueba(dos, { e1: pe[0].clave, e2: 'z' }, null).porEje[0].leccion).toEqual(leccion);
    expect(calificarPrueba(dos, {}, null).porEje[0].leccion).toEqual(leccion);
  });

  it('2/3 no es menor que el umbral', () => {
    const tresDeEvaluacionDosBien = [
      conEjes(pe[0], 'e1', evaluacion),
      conEjes(pe[0], 'e2', evaluacion),
      conEjes(pe[0], 'e3', evaluacion),
    ];
    const r = { e1: pe[0].clave, e2: pe[0].clave };
    const [eje] = calificarPrueba(tresDeEvaluacionDosBien, r, null).porEje;
    expect(eje).toMatchObject({ correctas: 2, total: 3, porcentaje: 67 });
    expect(eje.repasar).toBe(false);
  });

  it('una pregunta con varios ejes cuenta en cada uno y una sin ejes no aparece', () => {
    const preguntas = [
      conEjes(pe[0], 'e1', ['planeacion-y-organizacion', 'evaluacion-del-aprendizaje']),
      conEjes(pe[0], 'e2', []),
    ];
    const r = { e1: pe[0].clave, e2: pe[0].clave };
    const porEje = calificarPrueba(preguntas, r, null).porEje;
    // El orden es el de EJES_REFERENCIA, no el de la pregunta.
    expect(porEje.map((f) => f.eje)).toEqual(['evaluacion-del-aprendizaje', 'planeacion-y-organizacion']);
    expect(porEje.every((f) => f.total === 1 && f.correctas === 1 && !f.repasar)).toBe(true);
  });

  it('separa ejes de componentes distintos y sigue el orden de los componentes de referencia', () => {
    const lcp = { ...lc[0], id: 'l1', ejes: ['lectura-critica'] };
    const pep = conEjes(pe[0], 'p1', evaluacion);
    const porEje = calificarPrueba([pep, lcp], {}, null).porEje;
    expect(porEje.map((f) => [f.componente, f.eje])).toEqual([
      ['lectura-critica', 'lectura-critica'],
      ['pedagogico', 'evaluacion-del-aprendizaje'],
    ]);
  });

  it('una prueba solo manda a repasar un eje con 2 preguntas o más', () => {
    const una = [conEjes(pe[0], 'e1', evaluacion)];
    const dos = [...una, conEjes(pe[0], 'e2', evaluacion)];
    expect(calificarPrueba(una, {}, null).porEje[0]).toMatchObject({ correctas: 0, total: 1, repasar: false });
    expect(calificarPrueba(dos, {}, null).porEje[0]).toMatchObject({ correctas: 0, total: 2, repasar: true });
  });
});

describe('textoAciertos', () => {
  it('concuerda en singular con una sola pregunta', () => {
    expect(textoAciertos(1, 1)).toBe('Acertaste 1 de 1 pregunta.');
    expect(textoAciertos(0, 1)).toBe('Acertaste 0 de 1 pregunta.');
  });
  it('usa el plural con varias preguntas', () => {
    expect(textoAciertos(2, 3)).toBe('Acertaste 2 de 3 preguntas.');
    expect(textoAciertos(0, 0)).toBe('Acertaste 0 de 0 preguntas.');
  });
});
