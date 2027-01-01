import { describe, expect, it } from 'vitest';
import { existsSync, readFileSync } from 'node:fs';
import { COMPONENTES_PRACTICA } from '../../src/lib/esquemas';
import {
  CUESTIONARIO,
  EJES_REFERENCIA,
  FORMATO_PRUEBA,
  FORMATO_SIMULACRO,
  FORMATO_DIAGNOSTICO,
  MINUTOS_POR_PREGUNTA,
  PRACTICA,
  UMBRAL_REPASO_EJE,
} from '@concurso/entrenamiento';
import { CONTENIDO } from '../contenido/leer-contenido';

describe('formato de la prueba y entrenamiento', () => {
  it('cumple las restricciones del formato de prueba', () => {
    expect([3, 4]).toContain(FORMATO_PRUEBA.opcionesPorPregunta);
    expect(FORMATO_PRUEBA.fuentes.length).toBeGreaterThan(0);
    for (const id of FORMATO_PRUEBA.fuentes) {
      expect(existsSync(`${CONTENIDO}/fuentes/${id}.yaml`), id).toBe(true);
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

  it('no atribuye a la CNSC una escala que no ha publicado y cita el mínimo aprobatorio', () => {
    // El Anexo y el Acuerdo 270 no dicen cómo se calculará el puntaje de 2026 (revisión final, F2).
    expect(FORMATO_PRUEBA.notaCalificacion).not.toMatch(/estandarizada/i);
    expect(FORMATO_PRUEBA.notaCalificacion).toMatch(/no ha publicado/);
    expect(FORMATO_PRUEBA.notaCalificacion).toMatch(/60 sobre 100/);
    expect(FORMATO_PRUEBA.notaCalificacion).toContain('Acuerdo 270 de 2026, art. 13');
    if (!FORMATO_PRUEBA.oficial) {
      // Tres opciones y ~2 minutos: los reporta una fuente secundaria no oficial (ConMérito, p. 1 del simulacro 1).
      // "De 2 a 5 preguntas por caso" es regla editorial: ninguna fuente la da.
      expect(FORMATO_PRUEBA.etiqueta).toMatch(/fuente secundaria no oficial/);
      expect(FORMATO_PRUEBA.etiqueta).toMatch(/ConMérito/);
      expect(FORMATO_PRUEBA.etiqueta).toMatch(/regla editorial de la plataforma/);
      const leccion = readFileSync(`${CONTENIDO}/lecciones/aprende/prueba-escrita.mdx`, 'utf-8');
      expect(leccion).toMatch(/fuente secundaria no oficial/);
      expect(leccion).toMatch(/regla editorial de la plataforma/);
      expect(leccion).not.toMatch(/ninguna fuente consultada da esas cifras/);
      expect(FORMATO_PRUEBA.etiqueta).not.toMatch(/se toma como referencia el concurso anterior/);
    }
  });

  it('los ejes de competencias blandas son los cuatro del Anexo Técnico 2.1', () => {
    expect(EJES_REFERENCIA.porComponente['competencias-blandas'].map((e) => e.id)).toEqual([
      'liderazgo',
      'etica',
      'trabajo-en-equipo',
      'ciudadania',
    ]);
    expect(EJES_REFERENCIA.fuentes).toContain('anexo-tecnico-2026');
    expect(EJES_REFERENCIA.etiqueta).not.toMatch(/integridad|valores/i);
  });

  it('los ejes de referencia están rotulados y no se repiten', () => {
    if (!EJES_REFERENCIA.oficial) expect(EJES_REFERENCIA.etiqueta).toMatch(/^Ejes provisionales/);
    expect(EJES_REFERENCIA.fuentes.length).toBeGreaterThan(0);
    for (const id of EJES_REFERENCIA.fuentes) {
      expect(existsSync(`${CONTENIDO}/fuentes/${id}.yaml`), id).toBe(true);
    }
    expect(Object.keys(EJES_REFERENCIA.porComponente).sort()).toEqual([...COMPONENTES_PRACTICA].sort());
    for (const ejes of Object.values(EJES_REFERENCIA.porComponente)) {
      expect(ejes.length).toBeGreaterThan(0);
      expect(new Set(ejes.map((e) => e.id)).size).toBe(ejes.length);
      for (const e of ejes) {
        expect(e.id).toMatch(/^[a-z0-9]+(-[a-z0-9]+)*$/);
        expect(e.nombre.length).toBeGreaterThan(2);
      }
    }
  });

  it('el umbral, los minutos y los tamaños del cuestionario son coherentes', () => {
    expect(UMBRAL_REPASO_EJE).toBeCloseTo(2 / 3);
    expect(MINUTOS_POR_PREGUNTA).toBeGreaterThan(0);
    expect([...CUESTIONARIO.tamanos]).toEqual([10, 20, 40]);
    expect(CUESTIONARIO.tamanos).toContain(CUESTIONARIO.tamanoInicial);
  });

  it('la ronda empieza en un tamaño de la lista y en la menor cabe el caso más largo', () => {
    expect([...PRACTICA.tamanos]).toEqual([5, 10, 20]);
    expect(PRACTICA.tamanoInicial).toBe(10);
    expect(PRACTICA.tamanos[0]).toBeGreaterThanOrEqual(FORMATO_PRUEBA.preguntasPorCaso!.max);
  });
});
