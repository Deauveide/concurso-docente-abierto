import { describe, expect, it } from 'vitest';
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { HECHOS_CAR } from '../hechos';
import { esquemaDatosOpecCar, SIGLAS_CORPORACION, slugCorporacion } from '../lib/opec';

const datos = esquemaDatosOpecCar.parse(JSON.parse(readFileSync(join('concursos', 'car-2026', 'datos', 'opec-car.json'), 'utf8')));
const corporaciones = [...new Set(datos.empleos.map((e) => e.corporacion))];

describe('opec-car.json', () => {
  it('cumple el esquema y su fecha es ISO', () => {
    expect(datos.consultado_en).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    expect(Number.isNaN(Date.parse(datos.consultado_en))).toBe(false);
  });

  it('las OPEC son únicas', () => {
    const opecs = datos.empleos.map((e) => e.opec);
    expect(new Set(opecs).size).toBe(opecs.length);
  });

  it('trae las 33 corporaciones', () => {
    expect(corporaciones).toHaveLength(HECHOS_CAR.corporaciones.valor);
  });

  it('cada corporación tiene su sigla, distinta, y es la de su acuerdo', () => {
    for (const c of corporaciones) expect(SIGLAS_CORPORACION.has(c), c).toBe(true);
    const slugs = corporaciones.map(slugCorporacion);
    expect(new Set(slugs).size).toBe(slugs.length);
    const deAcuerdos = readdirSync(join('concursos', 'car-2026', 'contenido', 'fuentes'))
      .filter((f) => /^acuerdo-\d+-2026-/.test(f))
      .map((f) => f.replace(/^acuerdo-\d+-2026-/, '').replace(/\.yaml$/, ''));
    expect(slugs.sort()).toEqual(deAcuerdos.sort());
  });

  it('solo trae la modalidad abierta', () => {
    for (const e of datos.empleos) expect(['abierto', 'abierto-discapacidad']).toContain(e.modalidad);
    for (const c of datos.convocatorias) expect(['abierto', 'abierto-discapacidad']).toContain(c.modalidad);
  });

  it('todo empleo tiene al menos una opción de requisito y una vacante', () => {
    for (const e of datos.empleos) {
      expect(e.opciones.length, String(e.opec)).toBeGreaterThan(0);
      expect(e.vacantes, String(e.opec)).toBeGreaterThan(0);
    }
  });

  it('la CVC, la corporación prioritaria, tiene empleos', () => {
    expect(datos.empleos.filter((e) => slugCorporacion(e.corporacion) === 'cvc').length).toBeGreaterThan(0);
  });

  it('cada opción leída pide o el bachillerato o algún NBC, no las dos cosas', () => {
    for (const e of datos.empleos)
      for (const o of e.opciones)
        if (o.lectura.estado === 'leido') expect(o.lectura.bachillerato === null, String(e.opec)).toBe(o.lectura.nbc.length > 0);
  });

  it('los años aprobados solo van con la forma aprobacion-anios', () => {
    for (const e of datos.empleos)
      for (const o of e.opciones)
        if (o.lectura.estado === 'leido') for (const n of o.lectura.nbc) expect(n.anios !== undefined, String(e.opec)).toBe(n.forma === 'aprobacion-anios');
  });

  it('algún NBC es de arquitectura', () => {
    const claves = datos.empleos.flatMap((e) => e.opciones.flatMap((o) => (o.lectura.estado === 'leido' ? o.lectura.nbc.map((n) => n.clave) : [])));
    expect(claves.some((c) => c.includes('ARQUITECTURA'))).toBe(true);
  });

  it('no trae ejes temáticos: no se publican', () => {
    for (const e of datos.empleos) expect('ejes' in e).toBe(false);
  });

  it('no trae correos', () => {
    expect(JSON.stringify(datos)).not.toMatch(/[\w.+-]+@[\w-]+\.[\w.]+/);
  });
});
