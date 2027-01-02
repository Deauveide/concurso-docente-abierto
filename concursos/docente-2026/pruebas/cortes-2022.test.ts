import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { emparejarEntidad, grupoDe, resumirLista, zonaDe } from '../../../scripts/opec-docente/lib/cortes.mjs';
import { CONTENIDO, leerYaml } from '../../../tests/contenido/leer-contenido';
import { esquemaCortes } from '../lib/cortes-esquema';
import type { DatosOpec } from '../lib/entidades';

const opec = JSON.parse(readFileSync('concursos/docente-2026/datos/opec-lengua-castellana.json', 'utf8')) as DatosOpec;

const fila = (puntaje: number, posicionMerito: boolean) => ({ puntaje, posicionMerito });

describe('resumirLista', () => {
  it('el corte es el puntaje de la última posición de mérito, venga como venga la lista', () => {
    const filas = [fila(60.1, false), fila(76.7, true), fila(64.94, true), fila(64.5, false)];
    expect(resumirLista(filas, 2, 1)).toEqual({ vacantes: 2, en_lista: 4, corte: 64.94, alcanzo_toda: false });
  });

  it('con menos personas que vacantes, alcanzó toda la lista', () => {
    expect(resumirLista([fila(70, true), fila(53.38, true)], 5, 1)).toEqual({
      vacantes: 5,
      en_lista: 2,
      corte: 53.38,
      alcanzo_toda: true,
    });
  });

  it('con tantas personas como vacantes, también', () => {
    expect(resumirLista([fila(70, true)], 1, 1).alcanzo_toda).toBe(true);
  });

  // Tras una renuncia, el Banco le quita la marca de mérito a esa persona y se la pone a quien sigue.
  it('si hubo renuncias, el corte sigue siendo el de las vacantes ofrecidas', () => {
    const renuncia = { ...fila(70, false), tipoNovedad: 'NO nombramiento' };
    expect(resumirLista([renuncia, fila(65, true), fila(60, true), fila(55, false)], 2, 1)).toEqual({
      vacantes: 2,
      en_lista: 4,
      corte: 65,
      alcanzo_toda: false,
    });
  });

  it('si la lista se usó para más vacantes, también', () => {
    const nombrada = { ...fila(60, true), tipoNovedad: 'Posesión' };
    expect(resumirLista([fila(70, true), nombrada], 1, 1).corte).toBe(70);
  });

  it('se detiene si las marcas de mérito no coinciden y ninguna novedad lo explica, y nombra el empleo', () => {
    expect(() => resumirLista([fila(70, true), fila(60, false)], 2, 181949)).toThrow('181949');
    expect(() => resumirLista([fila(70, false), fila(60, true)], 1, 181949)).toThrow('181949');
  });

  it('se detiene si un puntaje no es un número', () => {
    expect(() => resumirLista([{ puntaje: null, posicionMerito: true }], 1, 181949)).toThrow('181949');
  });

  it('solo devuelve cifras, aunque la fila traiga datos de la persona', () => {
    const r = resumirLista([{ ...fila(70, true), nombresElegible: 'X', identificacion: '1' }], 1, 1);
    expect(Object.keys(r).sort()).toEqual(['alcanzo_toda', 'corte', 'en_lista', 'vacantes']);
  });
});

describe('emparejarEntidad', () => {
  const lista = [
    { slug: 'cartago', entidad: 'Secretaría de Educación de Cartago', tipo_etc: 'municipio' },
    { slug: 'arauca', entidad: 'Secretaría de Educación de Arauca', tipo_etc: 'departamento' },
  ];

  it('reconoce las variantes del nombre', () => {
    expect(emparejarEntidad('SECRETARÍA DE EDUCACIÓN MUNICIPIO DE CARTAGO - ADMINISTRATIVOS', lista)).toBe('cartago');
    expect(emparejarEntidad('SECRETARÍA DE EDUCACIÓN DISTRITO ESPECIAL DE SANTIAGO DE CALI', opec.entidades)).toBe('cali');
    expect(emparejarEntidad('SECRETARÍA DE EDUCACIÓN DEPARTAMENTO VALLE DEL CAUCA', opec.entidades)).toBe('valle-del-cauca');
  });

  it('no confunde un departamento con el municipio del mismo nombre', () => {
    expect(emparejarEntidad('SECRETARÍA DE EDUCACIÓN DEPARTAMENTO DE ARAUCA', lista)).toBe('arauca');
    expect(emparejarEntidad('SECRETARÍA DE EDUCACIÓN MUNICIPIO DE ARAUCA', lista)).toBeNull();
  });

  it('lo desconocido da null', () => {
    expect(emparejarEntidad('ESCUELA SUPERIOR DE ADMINISTRACIÓN PÚBLICA', opec.entidades)).toBeNull();
  });
});

describe('zonaDe', () => {
  it('sale del final del nombre del proceso', () => {
    expect(zonaDe('Secretaría de Educación Municipio de Tuluá_No Rural')).toBe('no_rural');
    expect(zonaDe('Secretaría de Educación Municipio de Tuluá_Rural')).toBe('rural');
    expect(zonaDe('Proceso de ascenso')).toBeNull();
  });
});

describe('grupoDe', () => {
  it('sale del nombre del proceso, pegado a la zona', () => {
    expect(grupoDe('Secretaría de Educación Distrital de Bogotá – Grupo B_Rural')).toBe('B');
    expect(grupoDe('Secretaría de Educación Departamento de Norte de Santander- Grupo A_No Rural')).toBe('A');
    expect(grupoDe('Secretaría de Educación Municipio de Tuluá_Rural')).toBeNull();
  });
});

describe('esquemaCortes', () => {
  const lista = { empleo: 181949, grupo: null, vacantes: 9, en_lista: 20, corte: 64.94, alcanzo_toda: false };
  const archivo = (l: object) => ({
    consultado_en: '2027-01-01',
    fuentes: ['simo-opec-2022'],
    cargo: 'DOCENTE DE AULA HUMANIDADES Y LENGUA CASTELLANA',
    entidades: [{ slug: 'tulua', no_rural: { estado: 'con-lista', listas: [l] }, rural: { estado: 'no-ofrecio' } }],
  });

  it('admite solo cifras', () => expect(esquemaCortes.safeParse(archivo(lista)).success).toBe(true));

  it.each(['nombre', 'documento', 'identificacion', 'nombresElegible'])('rechaza una lista con «%s»', (campo) => {
    expect(esquemaCortes.safeParse(archivo({ ...lista, [campo]: 'x' })).success).toBe(false);
  });
});

describe('datos/cortes-2022.json', () => {
  const leer = () => esquemaCortes.parse(JSON.parse(readFileSync('concursos/docente-2026/datos/cortes-2022.json', 'utf8')));
  const de = (slug: string) => leer().entidades.find((e) => e.slug === slug)!;
  const corte = (slug: string, zona: 'no_rural' | 'rural') => {
    const z = de(slug)[zona];
    return z.estado === 'con-lista' ? z.listas.map((l) => l.corte) : z.estado;
  };

  it('trae las 89 entidades de 2026, cada una una vez', () => {
    const datos = leer();
    expect(datos.entidades.map((e) => e.slug)).toEqual(opec.entidades.map((e) => e.slug));
    expect(datos.entidades).toHaveLength(89);
  });

  it('las fuentes existen en el paquete', () => {
    const ids = leerYaml(`${CONTENIDO}/fuentes`).map((f) => f.id);
    for (const id of leer().fuentes) expect(ids).toContain(id);
  });

  // Consulta directa del 1 de enero de 2027, hecha aparte de este generador.
  it('reproduce las cifras consultadas para el Valle del Cauca', () => {
    expect(corte('cartago', 'no_rural')).toEqual([62.13]);
    expect(corte('cartago', 'rural')).toEqual([61.46]);
    expect(corte('valle-del-cauca', 'no_rural')).toEqual([65.52]);
    expect(corte('valle-del-cauca', 'rural')).toEqual([61.92]);
    expect(corte('tulua', 'no_rural')).toEqual([64.94]);
    expect(corte('tulua', 'rural')).toEqual([59.68]);
    expect(corte('cali', 'no_rural')).toEqual([63.92]);
    expect(corte('cali', 'rural')).toEqual([61.9]);
    expect(corte('guadalajara-de-buga', 'no_rural')).toEqual([61.21]);
    expect(corte('guadalajara-de-buga', 'rural')).toEqual([62.77]);
    expect(corte('yumbo', 'no_rural')).toEqual([63.92]);
    expect(corte('palmira', 'no_rural')).toEqual([64.48]);
  });
});
