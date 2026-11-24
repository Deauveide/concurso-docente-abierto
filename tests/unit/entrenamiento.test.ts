import { describe, expect, it } from 'vitest';
import { existsSync } from 'node:fs';
import { COMPONENTES_PRACTICA } from '../../src/lib/esquemas';
import {
  FORMATO_PRUEBA,
  FORMATO_SIMULACRO,
  FORMATO_DIAGNOSTICO,
} from '../../src/config/entrenamiento';

describe('formato de la prueba y entrenamiento', () => {
  it('cumple las restricciones del formato de prueba', () => {
    expect([3, 4]).toContain(FORMATO_PRUEBA.opcionesPorPregunta);
    expect(FORMATO_PRUEBA.fuentes.length).toBeGreaterThan(0);
    for (const id of FORMATO_PRUEBA.fuentes) {
      expect(existsSync(`src/content/fuentes/${id}.yaml`), id).toBe(true);
    }
    if (!FORMATO_PRUEBA.oficial) {
      expect(FORMATO_PRUEBA.etiqueta).toMatch(/^Formato provisional/);
    }
    expect(FORMATO_PRUEBA.notaCalificacion.length).toBeGreaterThan(20);
    const r = FORMATO_PRUEBA.preguntasPorCaso;
    if (r) {
      expect(r.min >= 1 && r.min <= r.max).toBe(true);
    }
    expect(Object.keys(FORMATO_SIMULACRO.preguntasPorComponente).sort()).toEqual(
      [...COMPONENTES_PRACTICA].sort()
    );
    for (const n of Object.values(FORMATO_SIMULACRO.preguntasPorComponente)) {
      expect(n >= 1 && n <= 12).toBe(true);
    }
    expect(FORMATO_SIMULACRO.minutos).toBeGreaterThan(0);
    expect(FORMATO_DIAGNOSTICO.preguntasPorComponente).toBeGreaterThanOrEqual(3);
  });
});
