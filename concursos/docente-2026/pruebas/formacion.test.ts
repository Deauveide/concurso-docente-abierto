import { describe, it, expect } from 'vitest';
import { CONDICIONES_FORMACION, NOTA_INTENSIDAD_FORMACION } from '../lib/formacion';

// Textos contrastados el 2026-11-20 con el Anexo Técnico (4.1.1 a) ii, 4.3, 5.1.4) y el Acuerdo 270 (art. 7, parágrafo sexto).
describe('formación continua', () => {
  it('reúne las cinco condiciones', () => {
    for (const condicion of [
      'pedagógica, didáctica o gestión educativa',
      'institución autorizada',
      'últimos 5 años',
      'más de 100 horas o 4 créditos',
      'a más tardar el último día de inscripciones',
    ]) {
      expect(CONDICIONES_FORMACION).toContain(condicion);
    }
  });

  it('cita la intensidad que pide el Anexo y no resuelve la ambigüedad', () => {
    expect(NOTA_INTENSIDAD_FORMACION).toContain('«mayor a cien (100) horas o cuatro (4) créditos académicos»');
    expect(NOTA_INTENSIDAD_FORMACION).toContain('no aclara si un curso de 4 créditos exactos cumple');
  });
});
