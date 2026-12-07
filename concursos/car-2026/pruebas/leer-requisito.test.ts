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
  it('lee un NBC con su disciplina', () => {
    expect(estudio.derecho).toBe('Título de PROFESIONAL en NBC: DERECHO Y AFINES Disciplina Académica: DERECHO.\n\n');
    expect(leerEstudio(estudio.derecho)).toEqual({
      estado: 'leido',
      nivelTitulo: 'profesional',
      nbc: [{ nombre: 'DERECHO Y AFINES', clave: 'DERECHO Y AFINES', disciplinas: ['DERECHO'] }],
    });
  });

  it('separa los NBC unidos por ,O, y los deja sin disciplinas cuando la OPEC no las nombra', () => {
    const l = leerEstudio(estudio.administracionContaduriaEconomia);
    expect(l).toEqual({
      estado: 'leido',
      nivelTitulo: 'profesional',
      nbc: [
        { nombre: 'ADMINISTRACION', clave: 'ADMINISTRACION', disciplinas: [] },
        { nombre: 'CONTADURIA PUBLICA', clave: 'CONTADURIA PUBLICA', disciplinas: [] },
        { nombre: 'ECONOMIA', clave: 'ECONOMIA', disciplinas: [] },
      ],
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
    expect(leerEstudio(estudio.bachilleratoCincoAnios)).toEqual({ estado: 'leido', nivelTitulo: 'bachiller', nbc: [] });
    expect(leerEstudio(estudio.tituloBachillerato)).toEqual({ estado: 'leido', nivelTitulo: 'bachiller', nbc: [] });
  });

  it('distingue el nivel tecnológico y el técnico profesional', () => {
    const t = leerEstudio(estudio.tecnologica);
    expect(t.estado === 'leido' && t.nivelTitulo).toBe('tecnologico');
    const tp = leerEstudio(estudio.tecnicaProfesional);
    expect(tp.estado === 'leido' && tp.nivelTitulo).toBe('tecnico-profesional');
    expect(tp.estado === 'leido' && tp.nbc[0]!.disciplinas).toEqual(['TECNICA PROFESIONAL EN ARCHIVO']);
  });

  it('lee el NBC de arquitectura', () => {
    const l = leerEstudio(estudio.arquitectura);
    expect(l.estado).toBe('leido');
    if (l.estado !== 'leido') return;
    expect(l.nbc[0]).toEqual({ nombre: 'ARQUITECTURA Y AFINES', clave: 'ARQUITECTURA Y AFINES', disciplinas: ['ARQUITECTURA'] });
  });

  // Review Focus 3: lo que no se entiende va a revisar en SIMO, con el motivo.
  it.each([
    ['con posgrado adicional', 'conPosgrado'],
    ['bachillerato con cursos de educación informal', 'bachilleratoConCursos'],
    ['aprobación de años de una carrera', 'aprobacionDeAnios'],
    ['terminación del pensum', 'terminacionPensum'],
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
