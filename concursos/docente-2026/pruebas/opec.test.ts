import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import type { DatosOpec } from '../lib/entidades';
import { TIPOS_ETC } from '@motor/lib/esquemas';
import { CONTENIDO, leerYaml } from '../../../tests/contenido/leer-contenido';

const datos = JSON.parse(readFileSync('concursos/docente-2026/datos/opec-lengua-castellana.json', 'utf8')) as DatosOpec;
const slugs = datos.entidades.map((e) => e.slug);

describe('datos de la OPEC de Lengua Castellana', () => {
  it('total_vacantes es la suma de las vacantes de las entidades', () => {
    expect(datos.total_vacantes).toBe(datos.entidades.reduce((suma, e) => suma + e.vacantes, 0));
  });

  it('los slugs son únicos y solo tienen minúsculas, dígitos y guiones', () => {
    expect(new Set(slugs).size).toBe(slugs.length);
    for (const slug of slugs) expect(slug).toMatch(/^[a-z0-9-]+$/);
  });

  it('las vacantes son enteros mayores o iguales a 0', () => {
    for (const e of datos.entidades) expect(Number.isInteger(e.vacantes) && e.vacantes >= 0, e.slug).toBe(true);
  });

  it('están las entidades que tendrán ficha', () => {
    for (const slug of ['tulua', 'valle-del-cauca', 'cali', 'cartago', 'guadalajara-de-buga']) {
      expect(slugs, slug).toContain(slug);
    }
  });

  it('la fuente existe en las fuentes del paquete', () => {
    expect(leerYaml(`${CONTENIDO}/fuentes`).map((f) => f.id)).toContain(datos.fuente);
  });

  it('cada entidad tiene un tipo de ETC válido y enlaza el PDF de su acuerdo en la CNSC', () => {
    for (const e of datos.entidades) {
      expect(TIPOS_ETC, e.slug).toContain(e.tipo_etc);
      expect(e.acuerdo_url, e.slug).toMatch(/^https:\/\/www\.cnsc\.gov\.co\/sites\/default\/files\/.+\.pdf$/);
    }
  });
});
