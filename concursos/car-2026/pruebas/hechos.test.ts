import { describe, expect, it } from 'vitest';
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { parse } from 'yaml';
import { esquemaFuente } from '@motor/lib/esquemas';
import { HECHOS_CAR, type Hecho } from '../hechos';

const DIR_FUENTES = join('concursos', 'car-2026', 'contenido', 'fuentes');

const fuentes = new Map(
  readdirSync(DIR_FUENTES)
    .filter((f) => f.endsWith('.yaml'))
    .map((f) => [f.replace(/\.yaml$/, ''), parse(readFileSync(join(DIR_FUENTES, f), 'utf8')) as unknown]),
);

/** Los Acuerdos 181 a 212 del 6 de agosto de 2026 y el 230 (CDMB): uno por corporación. */
const NUMEROS_ACUERDOS = [...Array.from({ length: 32 }, (_, i) => 181 + i), 230];

function esHecho(x: unknown): x is Hecho<unknown> {
  return typeof x === 'object' && x !== null && 'valor' in x && 'cita' in x && 'fuentes' in x && 'verificado' in x;
}

/** Todos los hechos de un árbol, con la ruta para que el fallo diga cuál es. */
function hechosDe(x: unknown, ruta = 'HECHOS_CAR'): [string, Hecho<unknown>][] {
  if (esHecho(x)) return [[ruta, x]];
  if (typeof x !== 'object' || x === null) return [];
  return Object.entries(x).flatMap(([k, v]) => hechosDe(v, `${ruta}.${k}`));
}

const hechos = hechosDe(HECHOS_CAR);

describe('fuentes del paquete CAR', () => {
  it('cada fuente valida contra esquemaFuente', () => {
    for (const [id, datos] of fuentes) {
      const r = esquemaFuente.safeParse(datos);
      expect(r.success, `${id}: ${r.success ? '' : r.error.message}`).toBe(true);
    }
  });

  it('existen las fuentes generales', () => {
    for (const id of ['anexo-tecnico-car-2026', 'resolucion-10567-2026', 'micrositio-car-cnsc', 'simo-opec-car-2026']) {
      expect(fuentes.has(id), id).toBe(true);
    }
  });

  it('hay un acuerdo por corporación: 181 a 212 y 230', () => {
    const acuerdos = [...fuentes.keys()].filter((id) => id.startsWith('acuerdo-'));
    for (const id of acuerdos) expect(id).toMatch(/^acuerdo-\d+-2026-[a-z0-9]+(-[a-z0-9]+)*$/);
    const numeros = acuerdos.map((id) => Number(id.split('-')[1])).sort((a, b) => a - b);
    expect(numeros).toEqual(NUMEROS_ACUERDOS);
  });
});

describe('HECHOS_CAR', () => {
  it('tiene hechos', () => {
    expect(hechos.length).toBeGreaterThan(0);
  });

  it('cada fuente citada existe', () => {
    for (const [ruta, h] of hechos) {
      for (const f of h.fuentes) expect(fuentes.has(f), `${ruta} cita ${f}`).toBe(true);
    }
  });

  it('todo hecho verificado tiene al menos una fuente y una cita', () => {
    for (const [ruta, h] of hechos.filter(([, h]) => h.verificado)) {
      expect(h.fuentes.length, ruta).toBeGreaterThan(0);
      expect(h.cita.trim().length, ruta).toBeGreaterThan(0);
    }
  });

  it('todo hecho sin verificar trae nota', () => {
    for (const [ruta, h] of hechos.filter(([, h]) => !h.verificado)) {
      expect(h.nota?.trim().length ?? 0, ruta).toBeGreaterThan(0);
    }
  });

  it('son 33 corporaciones', () => {
    expect(HECHOS_CAR.corporaciones.valor).toBe(33);
  });

  it('son los Procesos 2884 a 2916', () => {
    expect(HECHOS_CAR.procesos.valor).toEqual({ desde: 2884, hasta: 2916 });
  });

  it('cada grupo de empleo declara sus pruebas', () => {
    for (const grupo of ['con-experiencia', 'sin-experiencia', 'con-ejecucion'] as const) {
      expect(HECHOS_CAR.pruebasPorGrupo[grupo].valor.length, grupo).toBeGreaterThan(0);
    }
  });
});
