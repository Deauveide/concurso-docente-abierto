import { describe, expect, it } from 'vitest';
import {
  filtrarEntidades,
  normalizarTexto,
  ordenarEntidades,
  textoConteo,
  type Entidad,
} from '../../src/lib/entidades';

const lista: Entidad[] = [
  {
    slug: 'tulua',
    entidad: 'Secretaría de Educación de Tuluá',
    departamento: 'Valle del Cauca',
    tipo_etc: 'municipio',
    vacantes: 12,
    acuerdo_url: 'https://www.cnsc.gov.co/tulua.pdf',
  },
  {
    slug: 'narino',
    entidad: 'Secretaría de Educación de Nariño',
    departamento: 'Nariño',
    tipo_etc: 'departamento',
    vacantes: 40,
    acuerdo_url: 'https://www.cnsc.gov.co/narino.pdf',
  },
  {
    slug: 'cali',
    entidad: 'Secretaría de Educación de Santiago de Cali',
    departamento: 'Valle del Cauca',
    tipo_etc: 'distrito',
    vacantes: 30,
    acuerdo_url: 'https://www.cnsc.gov.co/cali.pdf',
  },
];

const slugs = (l: Entidad[]) => l.map((e) => e.slug);

describe('normalizarTexto', () => {
  it('quita tildes y pasa a minúsculas', () => expect(normalizarTexto('Tuluá')).toBe('tulua'));
});

describe('filtrarEntidades', () => {
  it('encuentra "tulua" sin tilde', () => expect(slugs(filtrarEntidades(lista, { texto: 'tulua' }))).toEqual(['tulua']));
  it('encuentra "NARINO" sin tilde ni minúsculas', () =>
    expect(slugs(filtrarEntidades(lista, { texto: 'NARINO' }))).toEqual(['narino']));
  it('filtra por departamento', () =>
    expect(slugs(filtrarEntidades(lista, { departamento: 'Valle del Cauca' }))).toEqual(['tulua', 'cali']));
  it('filtra por tipo de entidad', () =>
    expect(slugs(filtrarEntidades(lista, { tipo: 'departamento' }))).toEqual(['narino']));
});

describe('ordenarEntidades', () => {
  it('ordena por vacantes de mayor a menor sin mutar la lista', () => {
    const original = slugs(lista);
    expect(slugs(ordenarEntidades(lista, 'vacantes', 'desc'))).toEqual(['narino', 'cali', 'tulua']);
    expect(slugs(lista)).toEqual(original);
  });
});

describe('textoConteo', () => {
  it('singular', () => expect(textoConteo(1, 12)).toBe('1 entidad · 12 vacantes'));
  it('plural con separador de miles', () => expect(textoConteo(83, 1531)).toBe('83 entidades · 1.531 vacantes'));
});
