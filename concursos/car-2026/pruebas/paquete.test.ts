import { describe, expect, it } from 'vitest';
import { leerPaqueteJson } from '@motor/motor/elegir-paquete.mjs';
import { PAQUETE } from '../paquete';

describe('paquete car-2026', () => {
  it('paquete.json cumple el contrato y no tiene entrenamiento', () => {
    const json = leerPaqueteJson('car-2026');
    expect(json.sitio.id).toBe('car-2026');
    expect(json.capacidades.entrenamiento).toBe(false);
    expect(json.sitio.base).toBe('/concurso-docente-abierto/car');
    expect(json.sitio.urlBase.endsWith(json.sitio.base)).toBe(true);
  });

  it('la navegación no apunta a páginas de entrenamiento', () => {
    const json = leerPaqueteJson('car-2026');
    for (const { ruta } of json.navegacion) {
      expect(ruta.startsWith('/entrenar/') || ruta.startsWith('/aprende/'), ruta).toBe(false);
    }
  });

  it('el almacén lleva el id del paquete', () => {
    expect(PAQUETE.almacen.progreso).toBe('car-2026-progreso');
    expect(PAQUETE.almacen.prefijoClaves).toBe('car-2026');
  });

  it('sin entrenamiento no hay componentes de práctica', () => {
    expect(PAQUETE.componentes).toEqual([]);
    expect(PAQUETE.areaActiva).toBeNull();
  });
});
