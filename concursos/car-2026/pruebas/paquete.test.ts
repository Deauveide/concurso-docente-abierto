import { describe, expect, it } from 'vitest';
import { leerPaqueteJson } from '@motor/motor/elegir-paquete.mjs';
import { EJES_REFERENCIA, FORMATO_PRUEBA, PRACTICA } from '../entrenamiento';
import { PAQUETE } from '../paquete';

describe('paquete car-2026', () => {
  it('paquete.json cumple el contrato y tiene entrenamiento, sin cálculo rápido', () => {
    const json = leerPaqueteJson('car-2026');
    expect(json.sitio.id).toBe('car-2026');
    expect(json.capacidades.entrenamiento).toBe(true);
    expect(json.capacidades.calculoRapido).toBe(false);
    expect(json.sitio.base).toBe('/concurso-docente-abierto/car');
    expect(json.sitio.urlBase.endsWith(json.sitio.base)).toBe(true);
  });

  it('la navegación lleva a Entrenar', () => {
    const json = leerPaqueteJson('car-2026');
    expect(json.navegacion).toContainEqual({ texto: 'Entrenar', ruta: '/entrenar/' });
  });

  it('el almacén lleva el id del paquete', () => {
    expect(PAQUETE.almacen.progreso).toBe('car-2026-progreso');
    expect(PAQUETE.almacen.prefijoClaves).toBe('car-2026');
  });

  it('declara los tres componentes de práctica, sin áreas', () => {
    expect(PAQUETE.componentes.map((c) => c.id)).toEqual(['comportamentales', 'base-comun', 'territorio-ambiente']);
    expect(PAQUETE.areaActiva).toBeNull();
  });

  it('el formato, los ejes y el simulacro se presentan como provisionales', () => {
    expect(FORMATO_PRUEBA.oficial).toBe(false);
    expect(FORMATO_PRUEBA.opcionesPorPregunta).toBe(3);
    expect(FORMATO_PRUEBA.etiqueta).toMatch(/^Formato provisional/);
    expect(EJES_REFERENCIA.oficial).toBe(false);
    expect(EJES_REFERENCIA.etiqueta).toMatch(/^Ejes provisionales/);
    // El 65,00 oficial es relativo al grupo de admitidos: la práctica no lo compara con un porcentaje de aciertos.
    expect(PAQUETE.prueba.minimoAprobatorio).toBeNull();
  });

  it('la ronda empieza en un tamaño de la lista y en la menor cabe el caso más largo', () => {
    expect([...PRACTICA.tamanos]).toEqual([6, 9, 18]);
    expect(PRACTICA.tamanoInicial).toBe(9);
    expect(PRACTICA.tamanos[0]).toBeGreaterThanOrEqual(FORMATO_PRUEBA.preguntasPorCaso!.max);
  });
});
