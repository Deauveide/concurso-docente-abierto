import { describe, expect, it } from 'vitest';
import type { PerfilAntecedentes } from '../../src/lib/antecedentes';
import { CLAVE_PERFIL, PERFIL_VACIO, cargarPerfil, guardarPerfil } from '../../src/lib/perfil-almacen';

const comunicador = {
  ...PERFIL_VACIO,
  titulosOtrasAreas: ['maestria'],
  saberProQuintil: 4,
  aniosDocenciaUniversitaria: 6,
} satisfies PerfilAntecedentes;

function almacenCon(valor: string): Pick<Storage, 'getItem'> {
  const mapa = new Map<string, string>([[CLAVE_PERFIL, valor]]);
  return { getItem: (k) => mapa.get(k) ?? null };
}

describe('cargarPerfil', () => {
  it('sin clave devuelve el perfil vacío', () => {
    const almacenSinClave: Pick<Storage, 'getItem'> = { getItem: () => null };
    expect(cargarPerfil(almacenSinClave)).toEqual(PERFIL_VACIO);
  });
  it('JSON dañado devuelve el perfil vacío', () => {
    expect(cargarPerfil(almacenCon('{'))).toEqual(PERFIL_VACIO);
  });
  it('forma antigua o ajena devuelve el perfil vacío', () => {
    expect(cargarPerfil(almacenCon('{"anios":3}'))).toEqual(PERFIL_VACIO);
  });
  it('almacenamiento bloqueado devuelve el perfil vacío', () => {
    expect(
      cargarPerfil({
        getItem: () => {
          throw new Error('bloqueado');
        },
      }),
    ).toEqual(PERFIL_VACIO);
  });
  it('nunca devuelve el objeto compartido PERFIL_VACIO', () => {
    const p = cargarPerfil({ getItem: () => null });
    expect(p).not.toBe(PERFIL_VACIO);
    expect(p.titulosEducacion).not.toBe(PERFIL_VACIO.titulosEducacion);
  });
  it('ida y vuelta con el perfil comunicador', () => {
    const mapa = new Map<string, string>();
    const escritura: Pick<Storage, 'setItem'> = { setItem: (k, v) => void mapa.set(k, v) };
    const lectura: Pick<Storage, 'getItem'> = { getItem: (k) => mapa.get(k) ?? null };
    guardarPerfil(escritura, comunicador);
    expect(cargarPerfil(lectura)).toEqual(comunicador);
  });
  it('guardarPerfil no lanza si el almacén está bloqueado', () => {
    expect(() =>
      guardarPerfil(
        {
          setItem: () => {
            throw new Error('cuota');
          },
        },
        comunicador,
      ),
    ).not.toThrow();
  });
});
