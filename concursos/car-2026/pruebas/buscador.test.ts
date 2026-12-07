import { describe, expect, it } from 'vitest';
import { leerEstudio } from '../../../scripts/opec-car/leer-requisito.mjs';
import textos from './datos/requisitos-simo.json';
import { avisoFrescura, buscarPorNbc, CLAVE_BACHILLERATO, enlaceSimo, entradasBusqueda, nbcDisponibles, sugerir, type FiltroEmpleos } from '../lib/buscador';
import { slugCorporacion, type EmpleoIndice, type LecturaEstudio, type NbcLeido, type OpcionRequisito } from '../lib/opec';

const nbc = (nombre: string, disciplinas: string[] = []): NbcLeido => ({ nombre, clave: nombre, disciplinas, nivel: 'profesional', forma: 'titulo' });

function opcion(lectura: LecturaEstudio, origen: OpcionRequisito['origen'] = 'principal', indice = 0): OpcionRequisito {
  return { origen, indice, estudio: 'texto de SIMO', experiencia: 'NO REQUIERE EXPERIENCIA', otros: null, lectura, experienciaMeses: 0, tipoExperiencia: 'no-requiere' };
}

const leido = (...nbcs: NbcLeido[]): LecturaEstudio => ({ estado: 'leido', bachillerato: null, nbc: nbcs, requisitoAdicional: null });
const POSGRADO = 'Titulo de postgrado en la modalidad de ESPECIALIZACION EN AREAS RELACIONADAS CON LAS FUNCIONES DEL EMPLEO.';
const revisar: LecturaEstudio = { estado: 'revisar-en-simo', motivo: 'trae requisitos adicionales' };

let siguiente = 1000;
function empleo(opciones: OpcionRequisito[], extra: Partial<EmpleoIndice> = {}): EmpleoIndice {
  return {
    opec: siguiente++,
    corporacion: 'CORPORACIÓN AUTÓNOMA REGIONAL DEL VALLE DEL CAUCA',
    departamentos: ['Valle del Cauca'],
    municipios: ['Cali'],
    denominacion: 'PROFESIONAL ESPECIALIZADO',
    codigo: '2028',
    grado: '16',
    nivel: 'Profesional',
    vacantes: 1,
    modalidad: 'abierto',
    opciones,
    equivalencias: [],
    ...extra,
  };
}

const ARQ = nbc('ARQUITECTURA Y AFINES', ['ARQUITECTURA']);
const AMB = nbc('INGENIERIA AMBIENTAL, SANITARIA Y AFINES', ['INGENIERIA AMBIENTAL']);
const DER = nbc('DERECHO Y AFINES', ['DERECHO']);
const CON = nbc('CONTADURIA PUBLICA');

const SIN_FILTRO: FiltroEmpleos = { nivel: null, corporacion: null, departamento: null, vacantesMin: 0 };

describe('nbcDisponibles', () => {
  it('indexa los NBC leídos con sus disciplinas y cuántos empleos los nombran', () => {
    const empleos = [
      empleo([opcion(leido(ARQ, AMB))]),
      empleo([opcion(leido(nbc('ARQUITECTURA Y AFINES', ['URBANISMO'])))]),
      empleo([opcion(revisar)]),
    ];
    const indice = nbcDisponibles(empleos);
    const arq = indice.find((n) => n.clave === 'ARQUITECTURA Y AFINES');
    expect(arq).toEqual({ clave: 'ARQUITECTURA Y AFINES', nombre: 'ARQUITECTURA Y AFINES', disciplinas: ['ARQUITECTURA', 'URBANISMO'], empleos: 2 });
    expect(indice.find((n) => n.clave === AMB.clave)?.empleos).toBe(1);
    expect(indice).toHaveLength(2);
  });
});

describe('sugerir (Review Focus 2)', () => {
  const nbcs = [ARQ, AMB, DER, CON, nbc('INGENIERIA CIVIL Y AFINES')];

  it('«Arquitecto» y «arquitec» llegan a ARQUITECTURA Y AFINES', () => {
    expect(sugerir('Arquitecto', nbcs).map((n) => n.nombre)).toContain('ARQUITECTURA Y AFINES');
    expect(sugerir('arquitec', nbcs).map((n) => n.nombre)).toContain('ARQUITECTURA Y AFINES');
  });

  it('«ingeniero ambiental» llega a INGENIERIA AMBIENTAL, SANITARIA Y AFINES y no a la civil', () => {
    const r = sugerir('ingeniero ambiental', nbcs).map((n) => n.nombre);
    expect(r).toContain('INGENIERIA AMBIENTAL, SANITARIA Y AFINES');
    expect(r).not.toContain('INGENIERIA CIVIL Y AFINES');
  });

  it('«Contador» llega a CONTADURIA PUBLICA; las palabras vacías no cuentan', () => {
    expect(sugerir('Contador', nbcs).map((n) => n.nombre)).toEqual(['CONTADURIA PUBLICA']);
    expect(sugerir('contador de la', nbcs).map((n) => n.nombre)).toEqual(['CONTADURIA PUBLICA']);
  });

  it('sin sinónimos: «abogado» no llega a DERECHO Y AFINES', () => {
    expect(sugerir('abogado', [DER])).toEqual([]);
  });

  it('lo que no coincide, o no tiene palabras, no sugiere nada', () => {
    expect(sugerir('zzzz', nbcs)).toEqual([]);
    expect(sugerir('   ', nbcs)).toEqual([]);
    expect(sugerir('de en', nbcs)).toEqual([]);
  });

  it('primero los NBC cuyo nombre coincide; luego los que coinciden por una disciplina', () => {
    const porDisciplina = nbc('INGENIERIA AMBIENTAL, SANITARIA Y AFINES', ['TECNOLOGIA EN SISTEMAS DE GESTION AMBIENTAL']);
    const porNombre = nbc('INGENIERIA DE SISTEMAS, TELEMATICA Y AFINES');
    expect(sugerir('ingeniero de sistemas', [porDisciplina, porNombre]).map((n) => n.nombre)).toEqual([porNombre.nombre, porDisciplina.nombre]);
  });

  it('no pasa de max', () => {
    const muchos = Array.from({ length: 12 }, (_, i) => nbc(`INGENIERIA ${String.fromCharCode(65 + i)}`));
    expect(sugerir('ingenieria', muchos)).toHaveLength(8);
    expect(sugerir('ingenieria', muchos, 3)).toHaveLength(3);
  });
});

describe('buscarPorNbc', () => {
  it('coincide con la clave exacta del NBC y devuelve sus disciplinas', () => {
    const e = empleo([opcion(leido(ARQ, AMB))]);
    const r = buscarPorNbc([e], 'ARQUITECTURA Y AFINES', SIN_FILTRO);
    expect(r.coincidencias).toEqual([{ empleo: e, rutas: [{ opcion: e.opciones[0], nbc: ARQ, requisitoAdicional: null }] }]);
    expect(r.porRevisar).toEqual([]);
  });

  it('un NBC leído con requisito adicional coincide y expone el texto literal', () => {
    const e = empleo([opcion({ estado: 'leido', bachillerato: null, nbc: [ARQ], requisitoAdicional: POSGRADO })]);
    const r = buscarPorNbc([e], 'ARQUITECTURA Y AFINES', SIN_FILTRO);
    expect(r.coincidencias).toHaveLength(1);
    expect(r.coincidencias[0]!.rutas[0]!.requisitoAdicional).toBe(POSGRADO);
    expect(r.porRevisar).toEqual([]);
  });

  it('devuelve la forma del NBC con el que coincide: aprobación de años', () => {
    const aprob: NbcLeido = { ...nbc('ARQUITECTURA'), forma: 'aprobacion-anios', anios: 2 };
    const e = empleo([opcion(leido(aprob))], { nivel: 'Técnico' });
    const [c] = buscarPorNbc([e], 'ARQUITECTURA', SIN_FILTRO).coincidencias;
    expect(c!.rutas.map((x) => x.nbc)).toEqual([aprob]);
  });

  it('sin coincidencias parciales: ARQUITECTURA no es ARQUITECTURA Y AFINES', () => {
    const e = empleo([opcion(leido(nbc('ARQUITECTURA')))]);
    expect(buscarPorNbc([e], 'ARQUITECTURA Y AFINES', SIN_FILTRO).coincidencias).toEqual([]);
  });

  it('las disciplinas vacías se devuelven vacías: la OPEC no restringe', () => {
    const e = empleo([opcion(leido(CON))]);
    expect(buscarPorNbc([e], 'CONTADURIA PUBLICA', SIN_FILTRO).coincidencias[0]!.rutas[0]!.nbc.disciplinas).toEqual([]);
  });

  // Review Focus 5
  it('un empleo cuya alternativa 2 admite el NBC coincide por esa alternativa', () => {
    const e = empleo([
      opcion(leido(DER)),
      opcion(leido(CON), 'alternativa', 1),
      opcion(leido(ARQ), 'alternativa', 2),
    ]);
    const [c] = buscarPorNbc([e], 'ARQUITECTURA Y AFINES', SIN_FILTRO).coincidencias;
    expect(c!.rutas.map((x) => [x.opcion.origen, x.opcion.indice])).toEqual([['alternativa', 2]]);
  });

  // Important 1 (revisión de la Task 6): todas las rutas, no solo la primera.
  it('OPEC 251159 (texto real): devuelve todas las rutas al NBC, y una no restringe disciplinas', () => {
    const SIS = 'INGENIERIA DE SISTEMAS, TELEMATICA Y AFINES';
    const op = (texto: string, origen: OpcionRequisito['origen'], indice: number) => ({ ...opcion(leerEstudio(texto), origen, indice), estudio: texto });
    const e = empleo([op(textos.opec251159.principal, 'principal', 0), op(textos.opec251159.alternativa1, 'alternativa', 1)], { opec: 251159, nivel: 'Técnico' });
    const r = buscarPorNbc([e], SIS, SIN_FILTRO);
    expect(r.coincidencias).toHaveLength(1);
    expect(r.porRevisar).toEqual([]);
    const rutas = r.coincidencias[0]!.rutas.map((x) => ({ origen: x.opcion.origen, indice: x.opcion.indice, nivel: x.nbc.nivel, forma: x.nbc.forma, anios: x.nbc.anios, disciplinas: x.nbc.disciplinas }));
    expect(rutas).toEqual([
      { origen: 'principal', indice: 0, nivel: 'tecnologico', forma: 'titulo', anios: undefined, disciplinas: ['TECNOLOGIA DE PROGRAMACION DE SISTEMAS INFORMATICOS', 'TECNOLOGIA DE SISTEMAS'] },
      { origen: 'alternativa', indice: 1, nivel: 'profesional', forma: 'aprobacion-anios', anios: 3, disciplinas: [] },
      { origen: 'alternativa', indice: 1, nivel: 'tecnologico', forma: 'aprobacion-anios', anios: 3, disciplinas: [] },
    ]);
    expect(rutas.some((x) => x.disciplinas.length === 0)).toBe(true);
  });

  it('un empleo sale una sola vez aunque varias opciones nombren el NBC', () => {
    const e = empleo([opcion(leido(ARQ)), opcion(leido(nbc('ARQUITECTURA Y AFINES')), 'alternativa', 1)]);
    const r = buscarPorNbc([e], 'ARQUITECTURA Y AFINES', SIN_FILTRO);
    expect(r.coincidencias).toHaveLength(1);
    expect(r.coincidencias[0]!.rutas.map((x) => x.nbc.disciplinas)).toEqual([['ARQUITECTURA'], []]);
  });

  it('las rutas solo salen de opciones leídas: una opción por revisar no aporta ruta', () => {
    const e = empleo([opcion(revisar), opcion(leido(ARQ), 'alternativa', 1)]);
    const [c] = buscarPorNbc([e], 'ARQUITECTURA Y AFINES', SIN_FILTRO).coincidencias;
    expect(c!.rutas.map((x) => x.opcion.indice)).toEqual([1]);
  });

  // Review Focus 3
  it('un empleo sin coincidencia con una opción por revisar va a porRevisar, nunca a coincidencias', () => {
    const e = empleo([opcion(revisar), opcion(leido(DER), 'alternativa', 1)]);
    const r = buscarPorNbc([e], 'ARQUITECTURA Y AFINES', SIN_FILTRO);
    expect(r.coincidencias).toEqual([]);
    expect(r.porRevisar).toEqual([e]);
  });

  it('un empleo leído entero y sin el NBC no sale en ninguna lista', () => {
    const r = buscarPorNbc([empleo([opcion(leido(DER))])], 'ARQUITECTURA Y AFINES', SIN_FILTRO);
    expect(r).toEqual({ coincidencias: [], porRevisar: [] });
  });

  it('si coincide por una opción leída, no va a porRevisar aunque otra esté por revisar', () => {
    const e = empleo([opcion(revisar), opcion(leido(ARQ), 'alternativa', 1)]);
    const r = buscarPorNbc([e], 'ARQUITECTURA Y AFINES', SIN_FILTRO);
    expect(r.coincidencias).toHaveLength(1);
    expect(r.porRevisar).toEqual([]);
  });

  describe('filtros', () => {
    const cvc = empleo([opcion(leido(ARQ))], { nivel: 'Profesional', vacantes: 3 });
    const cra = empleo([opcion(leido(ARQ))], {
      corporacion: 'CORPORACIÓN AUTÓNOMA REGIONAL DEL ATLÁNTICO',
      departamentos: ['Atlántico'],
      nivel: 'Técnico',
      vacantes: 1,
    });
    const porRevisarCra = empleo([opcion(revisar)], { corporacion: 'CORPORACIÓN AUTÓNOMA REGIONAL DEL ATLÁNTICO', departamentos: ['Atlántico'] });
    const todos = [cvc, cra, porRevisarCra];
    const opecs = (f: Partial<FiltroEmpleos>) => {
      const r = buscarPorNbc(todos, 'ARQUITECTURA Y AFINES', { ...SIN_FILTRO, ...f });
      return { coincidencias: r.coincidencias.map((c) => c.empleo.opec), porRevisar: r.porRevisar.map((e) => e.opec) };
    };

    it('nivel', () => {
      expect(opecs({ nivel: 'Técnico' }).coincidencias).toEqual([cra.opec]);
    });
    it('corporación, por su slug', () => {
      expect(opecs({ corporacion: 'cvc' })).toEqual({ coincidencias: [cvc.opec], porRevisar: [] });
      expect(opecs({ corporacion: 'cra' })).toEqual({ coincidencias: [cra.opec], porRevisar: [porRevisarCra.opec] });
    });
    it('departamento', () => {
      expect(opecs({ departamento: 'Valle del Cauca' }).coincidencias).toEqual([cvc.opec]);
    });
    it('vacantes mínimas', () => {
      expect(opecs({ vacantesMin: 2 })).toEqual({ coincidencias: [cvc.opec], porRevisar: [] });
    });
    it('la clave del NBC se normaliza', () => {
      expect(buscarPorNbc(todos, 'Arquitectura y afines', SIN_FILTRO).coincidencias).toHaveLength(2);
    });
  });
});

// Review Focus 4
describe('avisoFrescura', () => {
  it('pasados 30 días, los datos están desactualizados', () => {
    expect(avisoFrescura('2026-12-01', new Date(2027, 0, 5))).toEqual({ dias: 35, desactualizado: true });
    expect(avisoFrescura('2026-12-01', new Date(2026, 11, 20))).toEqual({ dias: 19, desactualizado: false });
    expect(avisoFrescura('2026-12-01', new Date(2026, 11, 31))).toEqual({ dias: 30, desactualizado: false });
  });
});

describe('enlaceSimo', () => {
  it('SIMO no tiene enlace directo a una OPEC: lleva a la oferta de empleos', () => {
    expect(enlaceSimo(246054)).toBe('https://simo.cnsc.gov.co/#ofertaEmpleo');
  });
});

describe('slugCorporacion', () => {
  it('da la sigla del acuerdo de la corporación', () => {
    expect(slugCorporacion('CORPORACIÓN AUTÓNOMA REGIONAL DEL VALLE DEL CAUCA')).toBe('cvc');
    expect(slugCorporacion('CORPORACIÓN AUTÓNOMA REGIONAL DE CUNDINAMARCA')).toBe('car');
    expect(slugCorporacion('CORPORACIÓN AUTÓNOMA REGIONAL DE NARIÑO')).toBe('corponarino');
  });
  it('un nombre que no conoce da un slug legible', () => {
    expect(slugCorporacion('Corporación Nueva del Río')).toBe('corporacion-nueva-del-rio');
  });
});

describe('la entrada «Bachillerato» (F-3)', () => {
  const bachiller = (forma: 'titulo' | 'aprobacion-anios', anios?: number, requisitoAdicional: string | null = null): LecturaEstudio => ({
    estado: 'leido',
    bachillerato: anios === undefined ? { forma } : { forma, anios },
    nbc: [],
    requisitoAdicional,
  });

  it('entradasBusqueda suma a los NBC una entrada «BACHILLERATO» con los empleos que lo piden', () => {
    const empleos = [
      empleo([opcion(bachiller('aprobacion-anios', 4))]),
      empleo([opcion(leido(ARQ)), opcion(bachiller('titulo'), 'alternativa', 1)]),
      empleo([opcion(leido(ARQ))]),
    ];
    const entradas = entradasBusqueda(empleos);
    expect(entradas.find((n) => n.clave === CLAVE_BACHILLERATO)).toEqual({ clave: CLAVE_BACHILLERATO, nombre: 'BACHILLERATO', disciplinas: [], empleos: 2 });
    expect(entradas.find((n) => n.clave === 'ARQUITECTURA Y AFINES')?.empleos).toBe(2);
    expect(entradasBusqueda([empleo([opcion(leido(ARQ))])]).some((n) => n.clave === CLAVE_BACHILLERATO)).toBe(false);
  });

  it('«Bachiller» la sugiere', () => {
    const entradas = entradasBusqueda([empleo([opcion(bachiller('titulo'))]), empleo([opcion(leido(ARQ))])]);
    expect(sugerir('Bachiller', entradas).map((n) => n.clave)).toEqual([CLAVE_BACHILLERATO]);
  });

  it('buscarPorNbc con la clave «BACHILLERATO» da las rutas con forma, años y lo que piden además', () => {
    const a = empleo([opcion(bachiller('aprobacion-anios', 4))]);
    const b = empleo([opcion(leido(ARQ)), opcion(bachiller('titulo', undefined, 'Curso de 40 horas'), 'alternativa', 2)]);
    const c = empleo([opcion(leido(ARQ))]);
    const { coincidencias } = buscarPorNbc([a, b, c], CLAVE_BACHILLERATO, SIN_FILTRO);
    expect(coincidencias.map((x) => x.empleo.opec)).toEqual([a.opec, b.opec]);
    const [ra] = coincidencias[0]!.rutas;
    expect(ra!.nbc).toMatchObject({ clave: CLAVE_BACHILLERATO, forma: 'aprobacion-anios', anios: 4, disciplinas: [] });
    expect(ra!.opcion.origen).toBe('principal');
    const [rb] = coincidencias[1]!.rutas;
    expect(rb!.nbc).toMatchObject({ clave: CLAVE_BACHILLERATO, forma: 'titulo' });
    expect(rb!.nbc.anios).toBeUndefined();
    expect(rb!.opcion).toMatchObject({ origen: 'alternativa', indice: 2 });
    expect(rb!.requisitoAdicional).toBe('Curso de 40 horas');
  });

  it('un NBC no trae las rutas de bachillerato', () => {
    const e = empleo([opcion(leido(ARQ)), opcion(bachiller('titulo'), 'alternativa', 1)]);
    const [c] = buscarPorNbc([e], 'ARQUITECTURA Y AFINES', SIN_FILTRO).coincidencias;
    expect(c!.rutas).toHaveLength(1);
    expect(c!.rutas[0]!.nbc.clave).toBe('ARQUITECTURA Y AFINES');
  });
});
