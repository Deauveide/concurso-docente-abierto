import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { detallesPorCorporacion, esquemaDatosOpecCar, indiceEmpleos, slugCorporacion } from '../lib/opec';

const datos = esquemaDatosOpecCar.parse(JSON.parse(readFileSync(join('concursos', 'car-2026', 'datos', 'opec-car.json'), 'utf8')));
// Workbox deja fuera del precaché, en silencio, lo que pasa de 2 MiB: no abriría sin conexión.
const LIMITE_PRECACHE = 2 * 1024 * 1024;
const bytes = (valor: unknown) => Buffer.byteLength(JSON.stringify(valor));

describe('lo que sirve el buscador', () => {
  it('el índice trae todos los empleos sin propósito ni funciones, y la fecha de consulta', () => {
    const indice = indiceEmpleos(datos);
    expect(indice.consultado_en).toBe(datos.consultado_en);
    expect(indice.empleos).toHaveLength(datos.empleos.length);
    for (const e of indice.empleos) {
      expect(e).not.toHaveProperty('proposito');
      expect(e).not.toHaveProperty('funciones');
      expect(e).not.toHaveProperty('ejes');
    }
  });

  it('el detalle va por corporación, con cada OPEC una vez', () => {
    const detalles = detallesPorCorporacion(datos);
    expect(detalles.size).toBe(new Set(datos.empleos.map((e) => e.corporacion)).size);
    const total = [...detalles.values()].reduce((n, d) => n + Object.keys(d).length, 0);
    expect(total).toBe(datos.empleos.length);
    const e = datos.empleos[0]!;
    expect(detalles.get(slugCorporacion(e.corporacion))![e.opec]).toEqual({ proposito: e.proposito, funciones: e.funciones });
  });

  it('cada archivo servido queda por debajo de 2 MiB', () => {
    expect(bytes(indiceEmpleos(datos))).toBeLessThan(LIMITE_PRECACHE);
    for (const [slug, d] of detallesPorCorporacion(datos)) expect(bytes(d), slug).toBeLessThan(LIMITE_PRECACHE);
  });
});
