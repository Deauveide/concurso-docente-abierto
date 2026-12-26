import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { buscarPorNbc, CLAVE_BACHILLERATO, clavesHermanas, entradasBusqueda, lugaresDe, nbcDisponibles, segunFormacion, sugerir, type FiltroEmpleos } from '../lib/buscador';
import { agruparRutas, etiquetaCorporacion, etiquetaOpcion, textoConteo, textoDisciplinas, textoReserva, textoRuta } from '../lib/buscador-vista';
import { esquemaDatosOpecCar, type NbcLeido } from '../lib/opec';

// Datos reales de SIMO: los mismos que sirve el buscador.
const datos = esquemaDatosOpecCar.parse(JSON.parse(readFileSync(join('concursos', 'car-2026', 'datos', 'opec-car.json'), 'utf8')));
const SIN_FILTRO: FiltroEmpleos = { nivel: null, corporacion: null, departamento: null, vacantesMin: 0 };
const SIS = 'INGENIERIA DE SISTEMAS, TELEMATICA Y AFINES';

const nbc = (extra: Partial<NbcLeido>): NbcLeido => ({ nombre: 'X', clave: 'X', disciplinas: [], nivel: 'profesional', forma: 'titulo', ...extra });

describe('textoRuta: el nivel y la forma en lenguaje claro', () => {
  it('título', () => {
    expect(textoRuta(nbc({}))).toBe('Título profesional');
    expect(textoRuta(nbc({ nivel: 'tecnologico' }))).toBe('Título tecnológico');
    expect(textoRuta(nbc({ nivel: 'tecnico-profesional' }))).toBe('Título técnico profesional');
    expect(textoRuta(nbc({ nivel: 'otro' }))).toBe('Título');
  });
  it('aprobación de años', () => {
    expect(textoRuta(nbc({ forma: 'aprobacion-anios', anios: 2 }))).toBe('Aprobación de 2 años de carrera profesional');
    expect(textoRuta(nbc({ forma: 'aprobacion-anios', anios: 1, nivel: 'tecnologico' }))).toBe('Aprobación de 1 año de carrera tecnológica');
    expect(textoRuta(nbc({ forma: 'aprobacion-anios', anios: 3, nivel: 'tecnico-profesional' }))).toBe(
      'Aprobación de 3 años de carrera técnica profesional',
    );
  });
  it('terminación del pensum', () => {
    expect(textoRuta(nbc({ forma: 'terminacion-pensum' }))).toBe('Terminación y aprobación del pensum de la carrera profesional');
  });
});

describe('textoDisciplinas', () => {
  it('nombra las disciplinas, o dice que esa ruta no las restringe', () => {
    expect(textoDisciplinas(nbc({ disciplinas: ['ARQUITECTURA'] }))).toBe('Disciplinas que admite: ARQUITECTURA.');
    expect(textoDisciplinas(nbc({ disciplinas: ['A', 'B'] }))).toBe('Disciplinas que admite: A, B.');
    expect(textoDisciplinas(nbc({}))).toBe('No restringe disciplinas.');
  });
});

describe('etiquetaOpcion', () => {
  it('requisito principal o alternativa N', () => {
    expect(etiquetaOpcion({ origen: 'principal', indice: 0 })).toBe('requisito principal');
    expect(etiquetaOpcion({ origen: 'alternativa', indice: 2 })).toBe('alternativa 2');
  });
});

describe('agruparRutas con la OPEC 251159 real (Ruling T6-3)', () => {
  const [c] = buscarPorNbc(datos.empleos.filter((e) => e.opec === 251159), SIS, SIN_FILTRO).coincidencias;

  it('tres rutas en dos grupos: el principal y la alternativa 1, que comparte opción', () => {
    const grupos = agruparRutas(c!.rutas);
    expect(grupos.map((g) => g.etiqueta)).toEqual(['requisito principal', 'alternativa 1']);
    expect(grupos.map((g) => g.rutas.map((r) => textoRuta(r.nbc)))).toEqual([
      ['Título tecnológico'],
      ['Aprobación de 3 años de carrera profesional', 'Aprobación de 3 años de carrera tecnológica'],
    ]);
  });

  it('solo la ruta principal restringe disciplinas; las otras dos lo dicen', () => {
    const textos = agruparRutas(c!.rutas).flatMap((g) => g.rutas.map((r) => textoDisciplinas(r.nbc)));
    expect(textos).toEqual([
      'Disciplinas que admite: TECNOLOGIA DE PROGRAMACION DE SISTEMAS INFORMATICOS, TECNOLOGIA DE SISTEMAS.',
      'No restringe disciplinas.',
      'No restringe disciplinas.',
    ]);
  });

  it('el requisito adicional va por grupo, literal', () => {
    expect(agruparRutas(c!.rutas).map((g) => g.requisitoAdicional)).toEqual([null, null]);
    const conAdicional = datos.empleos.find((e) =>
      e.opciones.some((o) => o.lectura.estado === 'leido' && o.lectura.requisitoAdicional !== null && o.lectura.nbc.length > 0),
    )!;
    const opcion = conAdicional.opciones.find((o) => o.lectura.estado === 'leido' && o.lectura.requisitoAdicional !== null)!;
    const lectura = opcion.lectura as Extract<typeof opcion.lectura, { estado: 'leido' }>;
    const [m] = buscarPorNbc([conAdicional], lectura.nbc[0]!.clave, SIN_FILTRO).coincidencias;
    const grupo = agruparRutas(m!.rutas).find((g) => g.etiqueta === etiquetaOpcion(opcion))!;
    expect(grupo.requisitoAdicional).toBe(lectura.requisitoAdicional);
  });
});

describe('dos claves para un mismo NBC, con datos reales', () => {
  const disponibles = nbcDisponibles(datos.empleos);

  it('«Arquitecto» sugiere las dos claves de arquitectura', () => {
    const claves = sugerir('Arquitecto', disponibles).map((n) => n.clave);
    expect(claves).toContain('ARQUITECTURA Y AFINES');
    expect(claves).toContain('ARQUITECTURA');
  });

  it('«ingeniero de sistemas» pone primero el NBC cuyo nombre coincide', () => {
    expect(sugerir('ingeniero de sistemas', disponibles)[0]!.clave).toBe(SIS);
  });

  it('clavesHermanas une las claves que solo difieren en «Y AFINES» o la puntuación', () => {
    expect(clavesHermanas('ARQUITECTURA Y AFINES', disponibles).map((n) => n.clave)).toEqual(['ARQUITECTURA']);
    expect(clavesHermanas('ARQUITECTURA', disponibles).map((n) => n.clave)).toEqual(['ARQUITECTURA Y AFINES']);
    expect(clavesHermanas('ANTROPOLOGIA Y ARTES LIBERALES', disponibles).map((n) => n.clave)).toEqual(['ANTROPOLOGIA, ARTES LIBERALES']);
  });

  it('no une núcleos distintos que solo comparten la primera palabra', () => {
    expect(clavesHermanas('MEDICINA', disponibles)).toEqual([]);
    expect(clavesHermanas(SIS, disponibles)).toEqual([]);
  });

  it('con la CVC: 4 empleos por ARQUITECTURA Y AFINES y 2 por ARQUITECTURA, 29 vacantes', () => {
    const cvc = { ...SIN_FILTRO, corporacion: 'cvc' };
    const a = buscarPorNbc(datos.empleos, 'ARQUITECTURA Y AFINES', cvc).coincidencias.map((c) => c.empleo);
    const b = buscarPorNbc(datos.empleos, 'ARQUITECTURA', cvc).coincidencias.map((c) => c.empleo);
    expect(a.map((e) => e.opec)).toEqual([251069, 251073, 251091, 251113]);
    expect(b.map((e) => e.opec)).toEqual([251071, 251074]);
    expect([...a, ...b].reduce((s, e) => s + e.vacantes, 0)).toBe(29);
  });

  it('con las dos claves a la vez, cada empleo sale una vez y los lugares suman lo mismo', () => {
    const dos = buscarPorNbc(datos.empleos, ['ARQUITECTURA Y AFINES', 'ARQUITECTURA'], SIN_FILTRO).coincidencias;
    const opecs = dos.map((c) => c.empleo.opec);
    expect(new Set(opecs).size).toBe(opecs.length);
    const lugares = lugaresDe(dos.map((c) => c.empleo));
    expect(lugares[0]).toMatchObject({ corporacion: 'CORPORACIÓN AUTÓNOMA REGIONAL DEL VALLE DEL CAUCA', empleos: 6, abiertas: 29, reservadas: 0 });
    expect(lugares.reduce((s, l) => s + l.empleos, 0)).toBe(opecs.length);
    expect(lugares.reduce((s, l) => s + l.abiertas + l.reservadas, 0)).toBe(dos.reduce((s, c) => s + c.empleo.vacantes, 0));
  });

  it('segunFormacion quita los empleos que solo admiten otra disciplina o una carrera técnica', () => {
    const dos = buscarPorNbc(datos.empleos, ['ARQUITECTURA Y AFINES', 'ARQUITECTURA'], SIN_FILTRO).coincidencias;
    const suyos = segunFormacion(dos, { nivel: 'profesional', disciplina: 'ARQUITECTURA' });
    const opecs = suyos.map((c) => c.empleo.opec);
    // 251188 pide dibujo arquitectónico; 261425, una carrera técnica profesional; 249048, ingeniería financiera.
    for (const ajeno of [251188, 261425, 249048]) {
      expect(dos.map((c) => c.empleo.opec)).toContain(ajeno);
      expect(opecs).not.toContain(ajeno);
    }
    expect(opecs).toEqual(expect.arrayContaining([251069, 251071, 251074]));
    expect(segunFormacion(dos, { nivel: null, disciplina: null })).toEqual(dos);
  });
});

describe('etiquetaCorporacion: corta, para que se lea en el celular', () => {
  it('la sigla primero y el resto del nombre sin el prefijo común', () => {
    expect(etiquetaCorporacion('CORPORACIÓN AUTÓNOMA REGIONAL DEL VALLE DEL CAUCA')).toBe('CVC — VALLE DEL CAUCA');
    expect(etiquetaCorporacion('CORPORACIÓN AUTÓNOMA REGIONAL DE CUNDINAMARCA')).toBe('CAR — CUNDINAMARCA');
    expect(etiquetaCorporacion('CORPORACIÓN AUTÓNOMA REGIONAL DE LA GUAJIRA')).toBe('CORPOGUAJIRA — LA GUAJIRA');
    expect(etiquetaCorporacion('CORPORACIÓN PARA EL DESARROLLO SOSTENIBLE DEL URABÁ')).toBe('CORPOURABA — URABÁ');
  });
  it('las 33 etiquetas son distintas', () => {
    const etiquetas = new Set(datos.empleos.map((e) => etiquetaCorporacion(e.corporacion)));
    expect(etiquetas.size).toBe(new Set(datos.empleos.map((e) => e.corporacion)).size);
  });
});

describe('vacantes reservadas para personas con discapacidad (I-1)', () => {
  const cvc = { ...SIN_FILTRO, corporacion: 'cvc' };
  const deSistemas = buscarPorNbc(datos.empleos, SIS, cvc).coincidencias.map((c) => c.empleo);
  const opec = (n: number) => datos.empleos.find((e) => e.opec === n)!;

  it('la OPEC 251067 es reservada y lleva la marca; una abierta no', () => {
    expect(opec(251067).modalidad).toBe('abierto-discapacidad');
    expect(textoReserva(opec(251067))).toBe('Vacante reservada para personas con discapacidad');
    expect(textoReserva(opec(251075))).toBeNull();
    expect(textoReserva({ modalidad: 'abierto-discapacidad', vacantes: 3 })).toBe('Vacantes reservadas para personas con discapacidad');
  });

  it('el conteo distingue los reservados: CVC con INGENIERIA DE SISTEMAS', () => {
    expect(deSistemas.map((e) => e.opec)).toContain(251067);
    expect(textoConteo(deSistemas)).toBe('9 empleos con 16 vacantes (2 reservados para personas con discapacidad).');
    expect(textoConteo([opec(251067)])).toBe('1 empleo con 1 vacante (1 reservado para personas con discapacidad).');
    expect(textoConteo([opec(251075)])).toBe('1 empleo con 6 vacantes.');
  });
});

describe('«Bachillerato» con datos reales (F-3)', () => {
  const cvc = { ...SIN_FILTRO, corporacion: 'cvc' };
  const bachiller = (extra: Partial<NbcLeido>) => nbc({ nombre: 'BACHILLERATO', clave: CLAVE_BACHILLERATO, nivel: 'otro', ...extra });

  it('textoRuta y textoDisciplinas hablan de bachillerato, no de carrera ni de disciplinas', () => {
    expect(textoRuta(bachiller({ forma: 'titulo' }))).toBe('Título de bachillerato');
    expect(textoRuta(bachiller({ forma: 'aprobacion-anios', anios: 4 }))).toBe('Aprobación de 4 años de bachillerato');
    expect(textoRuta(bachiller({ forma: 'aprobacion-anios', anios: 1 }))).toBe('Aprobación de 1 año de bachillerato');
    expect(textoDisciplinas(bachiller({ forma: 'titulo' }))).toBeNull();
  });

  it('las sugerencias de «Bachiller» traen la entrada, que cuenta todos los empleos que lo piden', () => {
    const [b] = sugerir('Bachiller', entradasBusqueda(datos.empleos));
    expect(b?.clave).toBe(CLAVE_BACHILLERATO);
    const conBachillerato = datos.empleos.filter((e) => e.opciones.some((o) => o.lectura.estado === 'leido' && o.lectura.bachillerato !== null));
    expect(b?.empleos).toBe(conBachillerato.length);
  });

  it('los 150 empleos que solo piden bachillerato, antes invisibles, ahora salen', () => {
    const soloBachillerato = datos.empleos.filter((e) => e.opciones.every((o) => o.lectura.estado === 'leido' && o.lectura.nbc.length === 0));
    expect(soloBachillerato).toHaveLength(150);
    expect(soloBachillerato.reduce((s, e) => s + e.vacantes, 0)).toBe(242);
    const halladas = new Set(buscarPorNbc(datos.empleos, CLAVE_BACHILLERATO, SIN_FILTRO).coincidencias.map((c) => c.empleo.opec));
    for (const e of soloBachillerato) expect(halladas.has(e.opec), `OPEC ${e.opec}`).toBe(true);
  });

  it('con la CVC: los 6 que solo piden bachillerato y el Secretario Ejecutivo 251115, por su alternativa 1', () => {
    const { coincidencias } = buscarPorNbc(datos.empleos, CLAVE_BACHILLERATO, cvc);
    expect(coincidencias.map((c) => c.empleo.opec).sort()).toEqual([251064, 251083, 251115, 253357, 253361, 255250, 255255]);
    const secretario = coincidencias.find((c) => c.empleo.opec === 251115)!;
    expect(agruparRutas(secretario.rutas).map((g) => g.etiqueta)).toEqual(['alternativa 1']);
    expect(textoRuta(secretario.rutas[0]!.nbc)).toBe('Título de bachillerato');
    const conductor = coincidencias.find((c) => c.empleo.opec === 253361)!;
    expect(textoRuta(conductor.rutas[0]!.nbc)).toBe('Aprobación de 4 años de bachillerato');
  });
});
