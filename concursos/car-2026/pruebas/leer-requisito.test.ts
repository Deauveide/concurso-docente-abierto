import { describe, expect, it } from 'vitest';
import { clave, leerEstudio, leerExperiencia } from '../../../scripts/opec-car/leer-requisito.mjs';
import textos from './datos/requisitos-simo.json';

const { estudio, experiencia } = textos;

describe('clave', () => {
  it('quita tildes, pasa a mayúsculas, colapsa espacios y quita el punto final', () => {
    expect(clave('  Ingeniería   ambiental, sanitaria y afines. ')).toBe('INGENIERIA AMBIENTAL, SANITARIA Y AFINES');
    expect(clave('INGENIERÏA DE SISTEMAS')).toBe('INGENIERIA DE SISTEMAS');
  });
});

describe('leerEstudio con textos reales de SIMO', () => {
  const titulo = (nombre: string, disciplinas: string[] = [], nivel = 'profesional') => ({ nombre, clave: nombre, disciplinas, nivel, forma: 'titulo' });

  it('lee un NBC con su disciplina', () => {
    expect(estudio.derecho).toBe('Título de PROFESIONAL en NBC: DERECHO Y AFINES Disciplina Académica: DERECHO.\n\n');
    expect(leerEstudio(estudio.derecho)).toEqual({
      estado: 'leido',
      bachillerato: null,
      nbc: [titulo('DERECHO Y AFINES', ['DERECHO'])],
      requisitoAdicional: null,
    });
  });

  it('separa los NBC unidos por ,O, y los deja sin disciplinas cuando la OPEC no las nombra', () => {
    expect(leerEstudio(estudio.administracionContaduriaEconomia)).toEqual({
      estado: 'leido',
      bachillerato: null,
      nbc: [titulo('ADMINISTRACION'), titulo('CONTADURIA PUBLICA'), titulo('ECONOMIA')],
      requisitoAdicional: null,
    });
  });

  it('conserva la coma dentro del nombre de un NBC', () => {
    const l = leerEstudio(estudio.geologiaConComa);
    expect(l.estado).toBe('leido');
    if (l.estado !== 'leido') return;
    expect(l.nbc.map((n) => n.nombre)).toEqual([
      'GEOLOGIA, OTROS PROGRAMAS DE CIENCIAS NATURALES',
      'INGENIERIA AMBIENTAL, SANITARIA Y AFINES',
      'INGENIERIA CIVIL Y AFINES',
    ]);
  });

  it('separa las disciplinas por « , »: el de DERECHO trae nueve', () => {
    const l = leerEstudio(estudio.derechoNueveDisciplinas);
    expect(l.estado).toBe('leido');
    if (l.estado !== 'leido') return;
    expect(l.nbc).toHaveLength(1);
    expect(l.nbc[0]!.disciplinas).toHaveLength(9);
    expect(l.nbc[0]!.disciplinas).toContain('DERECHO');
    expect(l.nbc[0]!.disciplinas).toContain('DERECHO Y CIENCIAS POLITICAS Y RELACIONES INTERNACIONALES');
  });

  it('lee disciplinas en varios NBC', () => {
    const l = leerEstudio(estudio.variasDisciplinas);
    expect(l.estado).toBe('leido');
    if (l.estado !== 'leido') return;
    expect(l.nbc.map((n) => n.disciplinas)).toEqual([
      ['ADMINISTRACION EN SEGURIDAD Y SALUD EN EL TRABAJO'],
      ['INGENIERIA EN HIGIENE Y SEGURIDAD OCUPACIONAL'],
      ['SALUD OCUPACIONAL', 'SEGURIDAD Y SALUD EN EL TRABAJO'],
    ]);
  });

  it('reconoce el bachillerato, aprobado por años o con título, sin NBC', () => {
    expect(estudio.bachilleratoCincoAnios).toBe('Aprobación de Cinco(5) Años  de BACHILLERATO.\n\n');
    expect(leerEstudio(estudio.bachilleratoCincoAnios)).toEqual({
      estado: 'leido',
      bachillerato: { forma: 'aprobacion-anios', anios: 5 },
      nbc: [],
      requisitoAdicional: null,
    });
    expect(leerEstudio(estudio.tituloBachillerato)).toEqual({ estado: 'leido', bachillerato: { forma: 'titulo' }, nbc: [], requisitoAdicional: null });
  });

  it('distingue el nivel tecnológico y el técnico profesional', () => {
    const t = leerEstudio(estudio.tecnologica);
    expect(t.estado === 'leido' && t.nbc.map((n) => n.nivel)).toEqual(['tecnologico', 'tecnologico']);
    const tp = leerEstudio(estudio.tecnicaProfesional);
    expect(tp.estado === 'leido' && tp.nbc[0]).toEqual(
      titulo('BIBLIOTECOLOGIA, OTROS DE CIENCIAS SOCIALES Y HUMANAS', ['TECNICA PROFESIONAL EN ARCHIVO'], 'tecnico-profesional'),
    );
  });

  it('da a cada NBC su nivel cuando el texto los mezcla', () => {
    const l = leerEstudio(estudio.nivelesMezclados);
    expect(l.estado).toBe('leido');
    if (l.estado !== 'leido') return;
    expect(l.nbc.map((n) => [n.nombre, n.nivel])).toEqual([
      ['ADMINISTRACION', 'tecnico-profesional'],
      ['BIBLIOTECOLOGIA, OTROS DE CIENCIAS SOCIALES Y HUMANAS', 'tecnico-profesional'],
      ['INGENIERIA INDUSTRIAL Y AFINES', 'tecnico-profesional'],
      ['ECONOMIA', 'profesional'],
    ]);
  });

  it('lee el NBC de arquitectura', () => {
    const l = leerEstudio(estudio.arquitectura);
    expect(l.estado).toBe('leido');
    if (l.estado !== 'leido') return;
    expect(l.nbc[0]).toEqual(titulo('ARQUITECTURA Y AFINES', ['ARQUITECTURA']));
  });

  it('un posgrado adicional queda leído, con su NBC y el posgrado literal como requisito adicional', () => {
    expect(leerEstudio(estudio.conPosgrado)).toEqual({
      estado: 'leido',
      bachillerato: null,
      nbc: [titulo('CONTADURIA PUBLICA')],
      requisitoAdicional: 'Titulo de postgrado en la modalidad de ESPECIALIZACION EN AREAS RELACIONADAS CON LAS FUNCIONES DEL EMPLEO.',
    });
  });

  it('los cursos de educación informal tras el bachillerato quedan como requisito adicional literal', () => {
    const l = leerEstudio(estudio.bachilleratoAprobadoConCurso);
    expect(l).toEqual({
      estado: 'leido',
      bachillerato: { forma: 'aprobacion-anios', anios: 4 },
      nbc: [],
      requisitoAdicional: 'Certificación de 8 Horas en EDUCACION INFORMAL Programa: CURSO DE ALTURAS.',
    });
    const c = leerEstudio(estudio.bachilleratoConCursos);
    expect(c.estado === 'leido' && c.requisitoAdicional).toMatch(/^Certificación de 20 Horas en EDUCACION INFORMAL Programa: .+\. Certificación de 20 Horas/);
  });

  it('«Aprobación de N años … en NBC» da la forma aprobacion-anios y los años', () => {
    expect(leerEstudio(estudio.aprobacionDeAnios)).toEqual({
      estado: 'leido',
      bachillerato: null,
      nbc: [{ nombre: 'ADMINISTRACION', clave: 'ADMINISTRACION', disciplinas: ['ADMINISTRACION DE EMPRESAS'], nivel: 'profesional', forma: 'aprobacion-anios', anios: 3 }],
      requisitoAdicional: null,
    });
    const cvc = leerEstudio(estudio.aprobacionDosAniosConArquitectura);
    expect(cvc.estado).toBe('leido');
    if (cvc.estado !== 'leido') return;
    expect(cvc.nbc).toHaveLength(13);
    expect(cvc.nbc.find((n) => n.clave === 'ARQUITECTURA')).toEqual({
      nombre: 'ARQUITECTURA',
      clave: 'ARQUITECTURA',
      disciplinas: [],
      nivel: 'profesional',
      forma: 'aprobacion-anios',
      anios: 2,
    });
  });

  it('«Terminación y aprobación del pensum» da la forma terminacion-pensum', () => {
    const l = leerEstudio(estudio.terminacionPensum);
    expect(l.estado).toBe('leido');
    if (l.estado !== 'leido') return;
    expect(l.nbc[0]).toEqual({ nombre: 'CONTADURIA PUBLICA', clave: 'CONTADURIA PUBLICA', disciplinas: ['CONTADURIA PUBLICA'], nivel: 'profesional', forma: 'terminacion-pensum' });
    expect(l.nbc.every((n) => n.forma === 'terminacion-pensum')).toBe(true);
  });

  // Review Focus 3: lo que no se entiende, o admite dos lecturas, va a revisar en SIMO con el motivo.
  it.each([
    ['NBC unidos por ,Y,', 'conjuncionY'],
    ['solo posgrado', 'soloPosgrado'],
  ] as const)('%s → revisar-en-simo', (_nombre, id) => {
    const l = leerEstudio(estudio[id]);
    expect(l.estado).toBe('revisar-en-simo');
    if (l.estado === 'revisar-en-simo') expect(l.motivo.length).toBeGreaterThan(0);
  });

  it('la redacción libre va a revisar-en-simo', () => {
    expect(leerEstudio('Profesional en cualquier área del conocimiento.').estado).toBe('revisar-en-simo');
    expect(leerEstudio('').estado).toBe('revisar-en-simo');
  });

  it('un párrafo extra que empieza por O o Y (otra alternativa o una conjunción) va a revisar', () => {
    expect(leerEstudio('Título de PROFESIONAL en NBC: ECONOMIA.\n\n,O, Título de TECNOLOGICA en NBC: ECONOMIA.').estado).toBe('revisar-en-simo');
    expect(leerEstudio('Título de PROFESIONAL en NBC: ECONOMIA.\n\nY Título de TECNOLOGICA en NBC: ECONOMIA.').estado).toBe('revisar-en-simo');
  });

  it('una continuación «NBC:» sin un título o una aprobación antes va a revisar', () => {
    expect(leerEstudio('NBC: ECONOMIA.').estado).toBe('revisar-en-simo');
  });
});


describe('leerExperiencia', () => {
  it('lee los meses entre paréntesis y el tipo', () => {
    expect(leerExperiencia('Diez y ocho(18) meses de EXPERIENCIA PROFESIONAL RELACIONADA')).toEqual({ meses: 18, tipo: 'profesional-relacionada' });
    expect(leerExperiencia(experiencia.dieciochoProfesionalRelacionada)).toEqual({ meses: 18, tipo: 'profesional-relacionada' });
    expect(leerExperiencia('Doce (12) meses de EXPERIENCIA RELACIONADA.')).toEqual({ meses: 12, tipo: 'relacionada' });
    expect(leerExperiencia(experiencia.relacionada)).toEqual({ meses: 6, tipo: 'relacionada' });
    expect(leerExperiencia(experiencia.laboral)).toEqual({ meses: 15, tipo: 'laboral' });
    expect(leerExperiencia(experiencia.profesional)).toEqual({ meses: 18, tipo: 'profesional' });
  });

  it('NO REQUIERE EXPERIENCIA → cero meses', () => {
    expect(leerExperiencia(experiencia.noRequiere)).toEqual({ meses: 0, tipo: 'no-requiere' });
  });

  it('convierte los años a meses', () => {
    expect(leerExperiencia(experiencia.enAnios)).toEqual({ meses: 72, tipo: 'relacionada' });
  });

  it('con dos tipos unidos por O y los mismos meses, da los meses y deja el tipo sin fijar', () => {
    expect(leerExperiencia(experiencia.relacionadaOLaboral)).toEqual({ meses: 12, tipo: null });
  });

  it('con meses distintos o unidos por Y, no fija nada', () => {
    expect(leerExperiencia(experiencia.mesesDistintos)).toEqual({ meses: null, tipo: null });
    expect(leerExperiencia(experiencia.laboralYRelacionada)).toEqual({ meses: null, tipo: null });
  });

  it('un texto que no entiende no fija nada', () => {
    expect(leerExperiencia('Experiencia en el sector ambiental')).toEqual({ meses: null, tipo: null });
  });
});
