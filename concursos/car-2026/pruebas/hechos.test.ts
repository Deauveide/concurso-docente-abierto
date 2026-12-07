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

  it('toda lista de pruebas suma 100 %', () => {
    for (const [ruta, h] of hechos) {
      const v = h.valor as unknown;
      const lista = Array.isArray(v) ? v : (v as { pruebas?: unknown })?.pruebas;
      if (!Array.isArray(lista) || !lista.every((p) => typeof p?.peso === 'number' && typeof p?.caracter === 'string')) continue;
      expect(lista.reduce((s, p: { peso: number }) => s + p.peso, 0), ruta).toBe(100);
    }
  });

  it('el 30/25/45 de ejecución cita solo los 14 acuerdos que lo traen: sin CODECHOCÓ', () => {
    const f = HECHOS_CAR.pruebasPorGrupo['con-ejecucion'].fuentes;
    expect(f).toHaveLength(14);
    expect(f).not.toContain('acuerdo-197-2026-codechoco');
    expect(f).toContain('acuerdo-198-2026-cvc');
  });

  it('las variantes de ejecución con antecedentes van por acuerdo: CODECHOCÓ y CVC', () => {
    expect(Object.keys(HECHOS_CAR.variantesEjecucion).sort()).toEqual(['codechoco', 'cvc']);
    expect(HECHOS_CAR.variantesEjecucion.codechoco.fuentes).toContain('acuerdo-197-2026-codechoco');
    expect(HECHOS_CAR.variantesEjecucion.cvc.fuentes).toContain('acuerdo-198-2026-cvc');
  });
});

describe('HECHOS_CAR.porCorporacion.cvc (corporación prioritaria)', () => {
  const cvc = hechosDe(HECHOS_CAR.porCorporacion.cvc, 'cvc');

  it('existe y tiene hechos', () => {
    expect(cvc.length).toBeGreaterThan(0);
  });

  it('todos sus hechos están verificados y citan el Acuerdo 198 o el modificatorio 219', () => {
    expect(fuentes.has('modificatorio-219-2026-cvc')).toBe(true);
    for (const [ruta, h] of cvc) {
      expect(h.verificado, ruta).toBe(true);
      expect(h.cita.trim().length, ruta).toBeGreaterThan(0);
      expect(
        h.fuentes.some((f) => f === 'acuerdo-198-2026-cvc' || f === 'modificatorio-219-2026-cvc'),
        ruta,
      ).toBe(true);
    }
  });

  it('es el Proceso de Selección 2909', () => {
    expect(HECHOS_CAR.porCorporacion.cvc.proceso.valor).toBe(2909);
  });
});

describe('HECHOS_CAR.inscripciones muestra cuándo se consultó (F-5)', () => {
  const { valor } = HECHOS_CAR.inscripciones;

  it('la fecha de consulta es la de la fuente de los avisos', () => {
    const avisos = fuentes.get('avisos-car-cnsc') as { consultado_en: string | Date };
    const consultado = avisos.consultado_en instanceof Date ? avisos.consultado_en.toISOString().slice(0, 10) : avisos.consultado_en;
    expect(valor.consultadoEn).toBe(consultado);
  });

  it('el texto no da por vigente una fecha que va a pasar sin decir de dónde sale', () => {
    expect(valor.texto).not.toMatch(/vigentes hasta/);
    expect(valor.texto).toMatch(/aviso del 16 de septiembre de 2026/);
  });
});
