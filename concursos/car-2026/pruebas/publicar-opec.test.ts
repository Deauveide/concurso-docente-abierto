import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { AVISO_NIVEL, avisoDeNivel, detallesPorCorporacion, dondeEstan, esquemaDatosOpecCar, indiceEmpleos, slugCorporacion } from '../lib/opec';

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
    const { corporacion, municipios, denominacion, codigo, grado, nivel, vacantes, modalidad, proposito, funciones } = e;
    expect(detalles.get(slugCorporacion(e.corporacion))![e.opec]).toEqual({
      corporacion, municipios, denominacion, codigo, grado, nivel, vacantes, modalidad, proposito, funciones,
    });
  });

  it('cada archivo servido queda por debajo de 2 MiB', () => {
    expect(bytes(indiceEmpleos(datos))).toBeLessThan(LIMITE_PRECACHE);
    for (const [slug, d] of detallesPorCorporacion(datos)) expect(bytes(d), slug).toBeLessThan(LIMITE_PRECACHE);
  });

  it('donde.json dice una sola vez en qué corporación está cada OPEC, y pesa poco', () => {
    const { consultado_en, corporaciones } = dondeEstan(datos);
    expect(consultado_en).toBe(datos.consultado_en);
    const opecs = Object.values(corporaciones).flat();
    expect(opecs).toHaveLength(datos.empleos.length);
    expect(new Set(opecs).size).toBe(opecs.length);
    const detalles = detallesPorCorporacion(datos);
    for (const [slug, lista] of Object.entries(corporaciones)) {
      expect(lista.map(String).sort(), slug).toEqual(Object.keys(detalles.get(slug)!).sort());
    }
    expect(bytes(dondeEstan(datos))).toBeLessThan(20 * 1024);
  });

  it('avisa que la práctica es del nivel profesional solo en los otros niveles', () => {
    expect(avisoDeNivel('Profesional')).toBeNull();
    expect(avisoDeNivel('Técnico')).toBe(AVISO_NIVEL);
    expect(avisoDeNivel('Asistencial')).toBe(AVISO_NIVEL);
    expect(new Set(datos.empleos.map((e) => e.nivel))).toEqual(new Set(['Profesional', 'Técnico', 'Asistencial']));
  });
});
