import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { buscarCargos, leerAncla, lugaresDelCargo, escribirAncla, type DatosCargos } from '../lib/postularse';
import { CONTENIDO, leerYaml } from '../../../tests/contenido/leer-contenido';

const datos = JSON.parse(readFileSync('concursos/docente-2026/datos/opec-cargos.json', 'utf8')) as DatosCargos;
const lengua = JSON.parse(readFileSync('concursos/docente-2026/datos/opec-lengua-castellana.json', 'utf8')) as {
  entidades: { slug: string; vacantes: number }[];
};
const ids = (r: ReturnType<typeof buscarCargos>, tipo: string) => r.filter((x) => x.coincidencia === tipo).map((x) => x.cargo.id);

describe('datos de los cargos docentes', () => {
  it('los totales son los del comunicado de la CNSC del 1 de diciembre de 2026', () => {
    expect(datos.total_abiertas).toBe(28952);
    expect(datos.total_reservadas).toBe(2259);
    const suma = (i: 0 | 1) => datos.entidades.reduce((s, e) => s + Object.values(e.cargos).reduce((t, p) => t + p[i], 0), 0);
    expect([suma(0), suma(1)]).toEqual([datos.total_abiertas, datos.total_reservadas]);
  });

  it('Lengua Castellana coincide con el comparador de entidades', () => {
    const porSlug = new Map(datos.entidades.map((e) => [e.slug, e.cargos['lengua-castellana']?.[0] ?? 0]));
    for (const e of lengua.entidades) expect(porSlug.get(e.slug), e.slug).toBe(e.vacantes);
  });

  it('la fuente existe en el paquete', () => {
    expect(leerYaml(`${CONTENIDO}/fuentes`).map((f) => f.id)).toContain(datos.fuente);
  });
});

describe('buscarCargos', () => {
  it('un comunicador social profesional: Lengua Castellana y los tres cargos directivos', () => {
    for (const texto of ['Comunicador social', 'comunicación social', 'COMUNICACION SOCIAL']) {
      const r = buscarCargos(datos.cargos, texto, 'profesional');
      expect(ids(r, 'nombra'), texto).toEqual(['lengua-castellana']);
      expect(ids(r, 'cualquiera'), texto).toEqual(['rector', 'director-rural', 'coordinador']);
      expect(r[0].titulos).toEqual(['COMUNICACIÓN SOCIAL']);
    }
  });

  it('«Comunicación social y periodismo» no es idéntico: queda como parecido, no como habilitado', () => {
    const r = buscarCargos(datos.cargos, 'Comunicación social y periodismo', 'profesional');
    expect(ids(r, 'nombra')).toEqual([]);
    expect(ids(r, 'parecido')).toEqual(['lengua-castellana']);
  });

  it('una arquitecta: artes plásticas y los cargos directivos', () => {
    const r = buscarCargos(datos.cargos, 'Arquitecta', 'profesional');
    expect(ids(r, 'nombra')).toEqual(['artes-plasticas']);
  });

  it('una ingeniera civil entra a física por su nombre y a matemáticas por «INGENIERÍAS»', () => {
    expect(ids(buscarCargos(datos.cargos, 'Ingeniera civil', 'profesional'), 'nombra')).toEqual(['matematicas', 'fisica']);
  });

  it('una sola palabra en común no basta para llamarlo parecido', () => {
    const r = buscarCargos(datos.cargos, 'Gestión social del riesgo', 'profesional');
    expect(ids(r, 'nombra')).toEqual([]);
    expect(ids(r, 'parecido')).toEqual([]);
  });

  it('palabras cortas y plurales: música, física, arte', () => {
    expect(ids(buscarCargos(datos.cargos, 'Músico', 'profesional'), 'nombra')).toContain('musica');
    expect(ids(buscarCargos(datos.cargos, 'Físico', 'profesional'), 'nombra')).toContain('fisica');
  });

  it('cualquier licenciatura habilita para primaria; el título profesional no', () => {
    expect(ids(buscarCargos(datos.cargos, 'Matemáticas', 'licenciatura'), 'cualquiera')).toContain('primaria');
    expect(buscarCargos(datos.cargos, 'Matemáticas', 'profesional').map((x) => x.cargo.id)).not.toContain('primaria');
  });

  it('las normalistas y la tecnología en educación no necesitan escribir una carrera', () => {
    expect(buscarCargos(datos.cargos, '', 'normalista').map((x) => x.cargo.id)).toEqual(['preescolar', 'primaria', 'director-rural']);
    expect(buscarCargos(datos.cargos, '', 'tecnologia').map((x) => x.cargo.id)).toEqual(['preescolar', 'primaria', 'director-rural']);
  });

  it('sin texto no se muestra ningún resultado a profesionales ni licenciados', () => {
    expect(buscarCargos(datos.cargos, '  ', 'profesional')).toEqual([]);
    expect(buscarCargos(datos.cargos, 'de la', 'licenciatura')).toEqual([]);
  });
});

describe('lugaresDelCargo', () => {
  it('trae solo entidades con vacantes, de más a menos, y filtra por departamento', () => {
    const todas = lugaresDelCargo(datos.entidades, 'lengua-castellana', '');
    expect(todas.every((l) => l.abiertas + l.reservadas > 0)).toBe(true);
    expect(todas.map((l) => l.abiertas)).toEqual(todas.map((l) => l.abiertas).toSorted((a, b) => b - a));
    const valle = lugaresDelCargo(datos.entidades, 'lengua-castellana', 'Valle del Cauca');
    expect(valle.find((l) => l.slug === 'tulua')?.abiertas).toBe(3);
    expect(valle.every((l) => l.departamento === 'Valle del Cauca')).toBe(true);
  });
});

describe('el ancla de la búsqueda', () => {
  it('va y vuelve, y descarta lo que no conoce', () => {
    const b = { texto: 'Comunicación social', via: 'profesional', cargo: 'lengua-castellana' } as const;
    expect(leerAncla(escribirAncla(b))).toEqual(b);
    expect(leerAncla('#titulo=x&via=otra')).toEqual({ texto: 'x', via: 'profesional', cargo: null });
    expect(leerAncla('')).toBeNull();
    expect(leerAncla('#contenido')).toBeNull();
  });
});
