import { describe, expect, it } from 'vitest';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { parse } from 'yaml';
import { HECHOS_CAR } from '../hechos';
import { hechosDelTexto } from '../lib/hechos-en-lecciones';
import { pesoDe } from '../lib/hechos-vista';

const DIR_RUTA = join('concursos', 'car-2026', 'contenido', 'lecciones', 'ruta');
const DIR_FUENTES = join('concursos', 'car-2026', 'contenido', 'fuentes');

/** Las seis lecciones de la Ruta del concurso, en el orden en que se leen. */
const SLUGS = ['etapas', 'inscripcion-simo', 'requisitos-minimos', 'pruebas', 'antecedentes', 'reclamaciones-y-elegibles'];

interface Leccion {
  slug: string;
  datos: Record<string, unknown>;
  cuerpo: string;
  texto: string;
}

function leer(slug: string): Leccion {
  const texto = readFileSync(join(DIR_RUTA, `${slug}.mdx`), 'utf8');
  const m = texto.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n([\s\S]*)$/);
  if (!m) throw new Error(`${slug}.mdx no tiene encabezado YAML`);
  return { slug, datos: parse(m[1]) as Record<string, unknown>, cuerpo: m[2], texto };
}

/**
 * La prosa de una lección, sin importaciones, exportaciones, componentes ni expresiones: lo que el autor escribió a mano.
 * Las cifras del concurso no pueden estar aquí; salen de HECHOS_CAR por DatoCar o TablaPruebas.
 */
function prosa(cuerpo: string): string {
  let texto = cuerpo
    .replace(/^(import|export) .*$/gm, '')
    .replace(/<[A-Z][\w.]*[^>]*\/>/g, ' ')
    .replace(/<\/?[A-Z][\w.]*[^>]*>/g, ' ');
  // Las expresiones pueden anidar llaves (`${…}` dentro de `{…}`): se quitan de adentro hacia afuera.
  for (let antes = ''; antes !== texto; ) {
    antes = texto;
    texto = texto.replace(/\{[^{}]*\}/g, ' ');
  }
  return texto;
}

const existentes = existsSync(DIR_RUTA) ? readdirSync(DIR_RUTA).filter((f) => f.endsWith('.mdx')) : [];
const lecciones = () => SLUGS.map(leer);
/** Las rutas de los hechos de HECHOS_CAR que nombra una lección. */
const hechosDe = (slug: string) => hechosDelTexto(HECHOS_CAR, leer(slug).cuerpo).resueltos.map((r) => r.ruta);

describe('lecciones de la Ruta del concurso (car-2026)', () => {
  it('existen las seis y no hay otras', () => {
    expect(existentes.map((f) => f.replace(/\.mdx$/, '')).sort()).toEqual([...SLUGS].sort());
  });

  it('el orden es único, de 1 a 6, en el orden de la lista', () => {
    expect(lecciones().map((l) => l.datos.orden)).toEqual([1, 2, 3, 4, 5, 6]);
  });

  it('son trámites elaborados con IA, verificados con fecha o en borrador', () => {
    for (const l of lecciones()) {
      expect(l.datos.componente, l.slug).toBe('tramite');
      expect(l.datos.elaborado_con, l.slug).toBe('ia');
      expect(['verificado-contra-fuente', 'borrador'], l.slug).toContain(l.datos.estado);
      if (l.datos.estado === 'verificado-contra-fuente') expect(l.datos.verificado_en, l.slug).toBeTruthy();
    }
  });

  it('cada fuente citada existe en contenido/fuentes', () => {
    for (const l of lecciones()) {
      const fuentes = l.datos.fuentes as string[];
      expect(fuentes.length, l.slug).toBeGreaterThan(0);
      for (const f of fuentes) expect(existsSync(join(DIR_FUENTES, `${f}.yaml`)), `${l.slug} cita ${f}`).toBe(true);
    }
  });

  it('ninguna dice "docente"', () => {
    for (const l of lecciones()) expect(l.texto, l.slug).not.toMatch(/docente/i);
  });

  it('cierran con "## Qué hacer ahora", que enlaza con enlace() a /empleos/', () => {
    for (const l of lecciones()) {
      const titulos = [...l.cuerpo.matchAll(/^## (.+)$/gm)].map((m) => m[1].trim());
      expect(titulos.at(-1), l.slug).toBe('Qué hacer ahora');
      const cierre = l.cuerpo.slice(l.cuerpo.lastIndexOf('## Qué hacer ahora'));
      expect(cierre, l.slug).toMatch(/enlace\(['"]\/empleos\/['"]\)/);
    }
  });

  it('la lección de antecedentes enlaza la calculadora en «Qué hacer ahora», y ninguna la promete como algo futuro', () => {
    const antecedentes = lecciones().find((l) => l.slug === 'antecedentes');
    expect(antecedentes).toBeDefined();
    const cierre = antecedentes!.cuerpo.slice(antecedentes!.cuerpo.lastIndexOf('## Qué hacer ahora'));
    expect(cierre).toMatch(/enlace\(['"]\/herramientas\/antecedentes\/['"]\)/);
    for (const l of lecciones()) expect(l.cuerpo, l.slug).not.toMatch(/calculadora[^.\n]*(llegará|pronto|próxima|todavía no|aún no)/i);
  });

  it('toda referencia a HECHOS_CAR resuelve a un hecho', () => {
    for (const l of lecciones()) {
      const { sinResolver } = hechosDelTexto(HECHOS_CAR, l.cuerpo);
      expect(sinResolver, l.slug).toEqual([]);
    }
  });

  it('la prosa no trae cifras escritas a mano: porcentajes, plazos o cantidades salen de HECHOS_CAR', () => {
    const cifra = /\d+([.,]\d+)?\s*%|\b\d+([.,]\d+)?\s+(d[ií]as?|mes(es)?|años?|horas?|puntos?|vacantes?|empleos?|SMDLV|MB|minutos?)\b/i;
    const fecha = /\b\d{1,2} de (enero|febrero|marzo|abril|mayo|junio|julio|agosto|septiembre|octubre|noviembre|diciembre)\b/i;
    for (const l of lecciones()) {
      const texto = prosa(l.cuerpo);
      expect(texto.match(cifra)?.[0] ?? null, l.slug).toBeNull();
      expect(texto.match(fecha)?.[0] ?? null, l.slug).toBeNull();
    }
  });

  it('las de pruebas y antecedentes muestran lo propio de la CVC (Ruling CVC-2)', () => {
    for (const slug of ['pruebas', 'antecedentes']) {
      expect(hechosDe(slug).some((r) => r.startsWith('porCorporacion.cvc.')), slug).toBe(true);
    }
  });

  it('la lección de pruebas puede decir que en la CVC las Tablas 8, 9, 10 y 12 son las generales', () => {
    const cvc = HECHOS_CAR.porCorporacion.cvc;
    expect(cvc.pruebasGeneral.valor).toEqual(HECHOS_CAR.pruebasPorGrupo['con-experiencia'].valor);
    expect(cvc.pruebasSinExperiencia.valor).toEqual(HECHOS_CAR.pruebasPorGrupo['sin-experiencia'].valor);
    expect(cvc.pruebasEjecucion.valor.pruebas).toEqual(HECHOS_CAR.pruebasPorGrupo['con-ejecucion'].valor);
    expect(cvc.pruebasReservaDiscapacidad.valor).toEqual(HECHOS_CAR.pruebasReservaDiscapacidad.valor);
  });

  it('ninguna lee HECHOS_CAR por posición (Ruling T8-3): un reordenamiento en hechos.ts no debe cambiar la cifra', () => {
    const porPosicion = /HECHOS_CAR(?:\.[\w$]+|\[\s*['"][^'"]+['"]\s*\])*(?:\.[\w$]+)*\[\s*\d+\s*\]/;
    for (const l of lecciones()) expect(l.cuerpo.match(porPosicion)?.[0] ?? null, l.slug).toBeNull();
  });

  it('cada pesoDe de las lecciones encuentra una sola prueba con su id', () => {
    const llamada = /pesoDe\(\s*(HECHOS_CAR[^,]+),\s*['"](\w+)['"]\s*\)/g;
    const llamadas = lecciones().flatMap((l) => [...l.cuerpo.matchAll(llamada)].map((m) => ({ slug: l.slug, ruta: m[1], id: m[2] })));
    expect(llamadas.length).toBeGreaterThan(0);
    for (const { slug, ruta, id } of llamadas) {
      const [resuelto] = hechosDelTexto(HECHOS_CAR, ruta).resueltos;
      expect(resuelto, `${slug}: ${ruta}`).toBeDefined();
      expect(() => pesoDe(resuelto.hecho as Parameters<typeof pesoDe>[0], id as Parameters<typeof pesoDe>[1]), `${slug}: ${ruta} → ${id}`).not.toThrow();
    }
  });

  it('la regla de las vacantes reservadas se limita a empleos que exigen experiencia (ronda 1, I-4)', () => {
    // Acuerdo 198, Tabla No. 9: las reservadas de empleos sin experiencia van con la tabla de su grupo; Anexo 6.3.1.
    expect(HECHOS_CAR.pruebasReservaDiscapacidad.nota).toMatch(/exigen experiencia/);
    expect(HECHOS_CAR.pruebasPorGrupo['sin-experiencia'].nota).toMatch(/reservadas/);
    const pruebas = leer('pruebas').cuerpo;
    expect(pruebas).toMatch(/resumen="[^"]*reservada[^"]*exige experiencia[^"]*"/);
    const antecedentes = leer('antecedentes').cuerpo;
    const dato = antecedentes.slice(antecedentes.indexOf('hecho={HECHOS_CAR.pruebasReservaDiscapacidad}'));
    expect(dato.slice(0, dato.indexOf('/>'))).toMatch(/exige experiencia/);
  });

  it('la de pruebas dice que los ejes temáticos no están publicados, con su hecho', () => {
    expect(hechosDe('pruebas')).toContain('ejesTematicos');
  });
});

describe('las lecciones no dicen más que la norma (revisión final, T8)', () => {
  const cuerpo = (slug: string) => leer(slug).cuerpo;

  it('etapas no compara con otros concursos sin fuente (M-4)', () => {
    expect(cuerpo('etapas')).not.toMatch(/frente a otros concursos/);
    expect(cuerpo('etapas')).toMatch(/^## Lo que conviene saber$/m);
  });

  it('etapas y requisitos mínimos dan la salvedad del parágrafo del art. 13 (Decreto 498 de 2020) (M-1)', () => {
    for (const slug of ['etapas', 'requisitos-minimos']) {
      expect(cuerpo(slug), slug).toMatch(/art\. 13, parágrafo/);
      expect(cuerpo(slug), slug).toMatch(/Decreto 498 de 2020/);
    }
  });

  it('el mismo día y a la misma hora lleva la salvedad del Anexo, 1.2.3 (M-2)', () => {
    expect(cuerpo('pruebas')).toMatch(/fechas distintas[^.]*\(Anexo, 1\.2\.3\)/);
    const unSolo = cuerpo('inscripcion-simo').slice(cuerpo('inscripcion-simo').indexOf('HECHOS_CAR.inscripcionUnSoloEmpleo'));
    expect(unSolo.slice(0, unSolo.indexOf('/>'))).toMatch(/fechas distintas/);
  });

  it('la exclusión del día de la prueba recoge el debido proceso y la prescripción médica (M-3)', () => {
    expect(cuerpo('pruebas')).not.toMatch(/queda excluido/);
    expect(cuerpo('pruebas')).toMatch(/debido proceso/);
    expect(cuerpo('pruebas')).toMatch(/prescripción médica/);
  });

  it('la guía de orientación no promete temas (M-5)', () => {
    expect(cuerpo('pruebas')).not.toMatch(/mientras no haya guía/i);
    expect(cuerpo('pruebas')).toMatch(/guía indicará la modalidad de las pruebas \(Anexo, 5\.1\)/);
  });

  it('los errores formales se pueden corregir en cualquier tiempo (M-6)', () => {
    expect(cuerpo('etapas')).toMatch(/errores formales[^.]*en cualquier tiempo[^.]*\(art\. 10, parágrafo 1\)/);
  });

  it('las reservadas sin experiencia citan los arts. 16 y 19', () => {
    expect(cuerpo('antecedentes')).toMatch(/no tienen valoración de antecedentes[^.]*\(arts\. 16 y 19\)/);
  });
});

describe('hechosDelTexto', () => {
  it('lee rutas con punto y con corchetes, y se detiene en el hecho', () => {
    const texto = "<DatoCar hecho={HECHOS_CAR.opec} texto={`${HECHOS_CAR.opec.valor.empleos}`} /> {HECHOS_CAR.pruebasPorGrupo['sin-experiencia']}";
    const { resueltos, sinResolver } = hechosDelTexto(HECHOS_CAR, texto);
    expect(resueltos.map((r) => r.ruta)).toEqual(['opec', 'pruebasPorGrupo.sin-experiencia']);
    expect(sinResolver).toEqual([]);
  });

  it('informa lo que no resuelve', () => {
    const { sinResolver } = hechosDelTexto(HECHOS_CAR, '{HECHOS_CAR.noExiste} {HECHOS_CAR.porCorporacion}');
    expect(sinResolver).toEqual(['noExiste', 'porCorporacion']);
  });

  it('distingue los hechos sin verificar', () => {
    const { resueltos } = hechosDelTexto(HECHOS_CAR, '{HECHOS_CAR.ejesTematicos} {HECHOS_CAR.opec}');
    expect(resueltos.map((r) => [r.ruta, r.hecho.verificado])).toEqual([
      ['ejesTematicos', false],
      ['opec', true],
    ]);
  });
});
