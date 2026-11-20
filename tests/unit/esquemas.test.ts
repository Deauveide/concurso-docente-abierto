import { describe, expect, it } from 'vitest';
import { esquemaFuente, esquemaLeccion, validarReglasPieza } from '../../src/lib/esquemas';

const leccionMinima = {
  titulo: 'Cómo inscribirse',
  componente: 'tramite',
  fuentes: ['anexo-tecnico-2026'],
  estado: 'borrador',
  elaborado_con: 'ia',
  resumen: 'Pasos para inscribirse en el concurso.',
  orden: 1,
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
});
