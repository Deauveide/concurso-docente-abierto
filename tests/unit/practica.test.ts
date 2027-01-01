import { describe, expect, it } from 'vitest';
import {
  ESTADO_INICIAL_PRACTICA,
  pasoPractica,
  retomarPractica,
  type EstadoPractica,
} from '../../src/lib/practica';
import { bancoPara } from '../e2e/datos/banco-prueba';

const preguntas = bancoPara('lectura-critica').preguntas;

describe('lógica de práctica', () => {
  it('responder sin elegir no cambia nada', () => {
    const res = pasoPractica(ESTADO_INICIAL_PRACTICA, { tipo: 'responder' }, preguntas);
    expect(res.estado).toEqual(ESTADO_INICIAL_PRACTICA);
    expect(res.respuesta).toBeNull();
  });

  it('responder la clave suma un acierto', () => {
    const elegida = preguntas[0].clave;
    const conEleccion = pasoPractica(
      ESTADO_INICIAL_PRACTICA,
      { tipo: 'elegir', opcion: elegida },
      preguntas
    );
    const respondida = pasoPractica(conEleccion.estado, { tipo: 'responder' }, preguntas);

    expect(respondida.estado.fase).toBe('respondida');
    if (respondida.estado.fase === 'respondida') {
      expect(respondida.estado.correcta).toBe(true);
      expect(respondida.estado.aciertos).toBe(1);
    }
    expect(respondida.respuesta).toEqual({
      preguntaId: preguntas[0].id,
      opcion: elegida,
      correcta: true,
    });
  });

  it('responder otra opción no suma acierto', () => {
    const incorrecta = preguntas[0].opciones.find((o) => o.id !== preguntas[0].clave)!.id;
    const conEleccion = pasoPractica(
      ESTADO_INICIAL_PRACTICA,
      { tipo: 'elegir', opcion: incorrecta },
      preguntas
    );
    const respondida = pasoPractica(conEleccion.estado, { tipo: 'responder' }, preguntas);

    expect(respondida.estado.fase).toBe('respondida');
    if (respondida.estado.fase === 'respondida') {
      expect(respondida.estado.correcta).toBe(false);
      expect(respondida.estado.aciertos).toBe(0);
    }
    expect(respondida.respuesta?.correcta).toBe(false);
  });

  it('responder dos veces no registra dos intentos', () => {
    const elegida = preguntas[0].clave;
    const conEleccion = pasoPractica(
      ESTADO_INICIAL_PRACTICA,
      { tipo: 'elegir', opcion: elegida },
      preguntas
    );
    const primeraVez = pasoPractica(conEleccion.estado, { tipo: 'responder' }, preguntas);
    const segundaVez = pasoPractica(primeraVez.estado, { tipo: 'responder' }, preguntas);

    expect(segundaVez.estado).toEqual(primeraVez.estado);
    expect(segundaVez.respuesta).toBeNull();
  });

  it('elegir después de responder se ignora', () => {
    const estadoRespondida: EstadoPractica = {
      fase: 'respondida',
      indice: 0,
      elegida: 'a',
      correcta: true,
      aciertos: 1,
    };
    const res = pasoPractica(estadoRespondida, { tipo: 'elegir', opcion: 'b' }, preguntas);
    expect(res.estado).toEqual(estadoRespondida);
    expect(res.respuesta).toBeNull();
  });

  it('siguiente antes de responder se ignora', () => {
    const res = pasoPractica(ESTADO_INICIAL_PRACTICA, { tipo: 'siguiente' }, preguntas);
    expect(res.estado).toEqual(ESTADO_INICIAL_PRACTICA);
    expect(res.respuesta).toBeNull();
  });

  it('siguiente en la última termina la ronda', () => {
    const ultima: EstadoPractica = {
      fase: 'respondida',
      indice: preguntas.length - 1,
      elegida: 'a',
      correcta: true,
      aciertos: 2,
    };
    const res = pasoPractica(ultima, { tipo: 'siguiente' }, preguntas);
    expect(res.estado).toEqual({
      fase: 'terminada',
      aciertos: 2,
      total: preguntas.length,
    });
    expect(res.respuesta).toBeNull();
  });
});

describe('retomar una ronda', () => {
  const [a, b] = preguntas;

  it('con la actual respondida vuelve a su retroalimentación', () => {
    expect(retomarPractica(preguntas, { [a.id]: a.clave, [b.id]: 'otra' }, 1)).toEqual({
      fase: 'respondida',
      indice: 1,
      elegida: 'otra',
      correcta: false,
      aciertos: 1,
    });
  });

  it('con la actual sin responder la pregunta otra vez', () => {
    expect(retomarPractica(preguntas, { [a.id]: a.clave }, 1)).toEqual({
      fase: 'preguntando',
      indice: 1,
      elegida: null,
      aciertos: 1,
    });
  });
});
