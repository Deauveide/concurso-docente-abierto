import { describe, expect, it } from 'vitest';
import { esquemaFicha, esquemaFuente, esquemaLeccion, validarReglasPieza } from '../../src/lib/esquemas';
import { leerFrontmatter, leerYaml } from './leer-contenido';

const BASE = 'src/content';
const fuentes = leerYaml(`${BASE}/fuentes`);
const lecciones = leerFrontmatter(`${BASE}/lecciones`);
const fichas = leerFrontmatter(`${BASE}/fichas`);
const idsFuentes = new Set(fuentes.map((f) => f.id));

describe('integridad del contenido', () => {
  it('toda fuente cumple el esquema', () => {
    expect(fuentes.length).toBeGreaterThan(0);
    for (const { id, datos } of fuentes) {
      const resultado = esquemaFuente.safeParse(datos);
      expect(resultado.success, `fuente ${id}: ${resultado.error?.message}`).toBe(true);
    }
  });

  it('toda lección cumple el esquema y las reglas', () => {
    for (const { id, datos } of lecciones) {
      const resultado = esquemaLeccion.safeParse(datos);
      expect(resultado.success, `lección ${id}: ${resultado.error?.message}`).toBe(true);
      if (resultado.success) expect(validarReglasPieza(resultado.data), `lección ${id}`).toEqual([]);
    }
  });

  it('toda ficha cumple el esquema y las reglas', () => {
    for (const { id, datos } of fichas) {
      const resultado = esquemaFicha.safeParse(datos);
      expect(resultado.success, `ficha ${id}: ${resultado.error?.message}`).toBe(true);
      if (resultado.success) expect(validarReglasPieza(resultado.data), `ficha ${id}`).toEqual([]);
    }
  });

  it('toda referencia a fuentes existe', () => {
    for (const { id, datos } of [...lecciones, ...fichas]) {
      const pieza = datos as { fuentes?: string[]; acuerdo?: string };
      for (const fuente of pieza.fuentes ?? []) {
        expect(idsFuentes.has(fuente), `${id} cita la fuente inexistente "${fuente}"`).toBe(true);
      }
      if (pieza.acuerdo !== undefined) {
        expect(idsFuentes.has(pieza.acuerdo), `${id} cita el acuerdo inexistente "${pieza.acuerdo}"`).toBe(true);
      }
    }
  });
});
