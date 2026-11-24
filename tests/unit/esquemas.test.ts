import { describe, expect, it } from 'vitest';
import {
  esquemaCaso,
  esquemaFuente,
  esquemaLeccion,
  esquemaPregunta,
  esquemaTarjeta,
  validarReglasPieza,
  validarReglasPregunta,
} from '../../src/lib/esquemas';

const leccionMinima = {
  titulo: 'Cómo inscribirse',
  componente: 'tramite',
  fuentes: ['anexo-tecnico-2026'],
  estado: 'borrador',
  elaborado_con: 'ia',
  resumen: 'Pasos para inscribirse en el concurso.',
  orden: 1,
};

const preguntaBase = {
  titulo: 'Inferencia en un texto breve',
  componente: 'lectura-critica',
  enunciado: '¿Qué se concluye del texto?',
  opciones: [
    { id: 'a', texto: 'Uno', justificacion: 'Es correcta porque el texto lo afirma en el segundo párrafo.' },
    { id: 'b', texto: 'Dos', justificacion: 'Es incorrecta porque confunde un ejemplo con la tesis del autor.' },
    { id: 'c', texto: 'Tres', justificacion: 'Es incorrecta porque generaliza más de lo que dice el texto.' },
  ],
  clave: 'a',
  dificultad: 2,
  fuentes: ['anexo-tecnico-2026'],
  estado: 'borrador',
  elaborado_con: 'ia',
};

describe('esquemas de contenido', () => {
  it('acepta una lección mínima válida', () => {
    expect(esquemaLeccion.safeParse(leccionMinima).success).toBe(true);
  });

  it('rechaza una lección sin fuentes', () => {
    expect(esquemaLeccion.safeParse({ ...leccionMinima, fuentes: [] }).success).toBe(false);
  });

  it('rechaza un contexto desconocido', () => {
    expect(esquemaLeccion.safeParse({ ...leccionMinima, contextos: ['playa'] }).success).toBe(false);
  });

  it('exige fecha a una pieza verificada', () => {
    expect(validarReglasPieza({ estado: 'verificado-contra-fuente' })).toEqual([
      'Una pieza verificada necesita la fecha verificado_en',
    ]);
  });

  it('un borrador no exige fecha', () => {
    expect(validarReglasPieza({ estado: 'borrador' })).toEqual([]);
  });

  it('rechaza una fuente con URL inválida', () => {
    const fuente = {
      titulo: 'Anexo Técnico',
      tipo: 'anexo',
      emisor: 'CNSC',
      anio: 2026,
      url: 'no-es-una-url',
      consultado_en: '2026-11-20',
    };
    expect(esquemaFuente.safeParse(fuente).success).toBe(false);
  });

  it('valida esquemas de pregunta, caso y tarjeta', () => {
    expect(esquemaPregunta.safeParse(preguntaBase).success).toBe(true);
    expect(
      esquemaPregunta.safeParse({ ...preguntaBase, opciones: preguntaBase.opciones.slice(0, 2) })
        .success
    ).toBe(false);
    expect(esquemaPregunta.safeParse({ ...preguntaBase, dificultad: 4 }).success).toBe(false);
    expect(esquemaPregunta.safeParse({ ...preguntaBase, componente: 'tramite' }).success).toBe(
      false
    );

    expect(validarReglasPregunta(preguntaBase)).toEqual([]);
    expect(validarReglasPregunta({ ...preguntaBase, clave: 'd' })).toEqual([
      'La clave "d" no está entre las opciones',
    ]);
    expect(
      validarReglasPregunta({
        ...preguntaBase,
        opciones: [preguntaBase.opciones[0], preguntaBase.opciones[0], preguntaBase.opciones[2]],
      })
    ).toEqual(['Ids de opción repetidos: a']);
    expect(
      validarReglasPregunta({
        ...preguntaBase,
        opciones: [
          preguntaBase.opciones[0],
          preguntaBase.opciones[1],
          { ...preguntaBase.opciones[2], texto: 'Ninguna de las anteriores' },
        ],
      })
    ).toEqual(['La opción c remite a otras opciones por su letra o como «las anteriores»']);
    expect(
      validarReglasPregunta({
        ...preguntaBase,
        opciones: [
          preguntaBase.opciones[0],
          preguntaBase.opciones[1],
          {
            ...preguntaBase.opciones[2],
            justificacion: 'Es incorrecta, igual que la opción B del caso.',
          },
        ],
      })
    ).toEqual(['La opción c remite a otras opciones por su letra o como «las anteriores»']);

    expect(
      esquemaTarjeta.safeParse({
        componente: 'pedagogico',
        anverso: '¿Qué reglamenta el Decreto 1290 de 2009?',
        reverso: 'La evaluación del aprendizaje y la promoción.',
        fuentes: ['anexo-tecnico-2026'],
        estado: 'borrador',
        elaborado_con: 'ia',
      }).success
    ).toBe(true);

    expect(
      esquemaCaso.safeParse({
        titulo: 'Caso',
        componente: 'pedagogico',
        texto: 'corto',
        fuentes: ['anexo-tecnico-2026'],
        estado: 'borrador',
        elaborado_con: 'ia',
      }).success
    ).toBe(false);
  });
});
