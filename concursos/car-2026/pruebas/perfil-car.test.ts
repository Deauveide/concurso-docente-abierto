import { describe, expect, it } from 'vitest';
import type { PerfilCar } from '../lib/antecedentes-car';
import {
  borrarEmpleoElegido,
  cargarEmpleoElegido,
  cargarPerfilCar,
  CLAVE_EMPLEO_ELEGIDO,
  CLAVE_PERFIL_CAR,
  guardarEmpleoElegido,
  guardarPerfilCar,
  PERFIL_CAR_VACIO,
} from '../lib/perfil-car';

function memoria(inicial: Record<string, string> = {}) {
  const datos = new Map(Object.entries(inicial));
  return {
    datos,
    getItem: (k: string) => datos.get(k) ?? null,
    setItem: (k: string, v: string) => void datos.set(k, v),
    removeItem: (k: string) => void datos.delete(k),
  };
}

const bloqueado = {
  getItem: () => {
    throw new DOMException('bloqueado', 'SecurityError');
  },
  setItem: () => {
    throw new DOMException('bloqueado', 'SecurityError');
  },
  removeItem: () => {
    throw new DOMException('bloqueado', 'SecurityError');
  },
};

const LLENO: PerfilCar = {
  titulos: ['maestria', 'especializacion'],
  horasEducacionInformal: 80,
  certificadosFormacionAcademica: 2,
  certificadosFormacionLaboral: 1,
  diasAdicionales: { profesionalRelacionada: 360, profesional: 100.5, relacionada: 0, laboral: 0 },
};

describe('perfil-car', () => {
  it('las claves llevan el prefijo del paquete', () => {
    expect(CLAVE_PERFIL_CAR).toBe('car-2026:perfil-antecedentes:v1');
    expect(CLAVE_EMPLEO_ELEGIDO).toBe('car-2026:empleo-elegido:v1');
  });

  it('ida y vuelta del perfil', () => {
    const m = memoria();
    guardarPerfilCar(m, LLENO);
    expect(m.datos.has(CLAVE_PERFIL_CAR)).toBe(true);
    expect(cargarPerfilCar(m)).toEqual(LLENO);
  });

  it('carga un perfil guardado con el formato de las casillas (un título por nivel) y uno con títulos repetidos', () => {
    const casillas = { ...LLENO, titulos: ['maestria', 'especializacion'] };
    expect(cargarPerfilCar(memoria({ [CLAVE_PERFIL_CAR]: JSON.stringify(casillas) }))).toEqual(casillas);
    const repetidos: PerfilCar = { ...LLENO, titulos: ['especializacion', 'especializacion', 'maestria'] };
    const m = memoria();
    guardarPerfilCar(m, repetidos);
    expect(cargarPerfilCar(m).titulos).toEqual(['especializacion', 'especializacion', 'maestria']);
  });

  it('sin perfil guardado, uno vacío nuevo (no el congelado)', () => {
    const p = cargarPerfilCar(memoria());
    expect(p).toEqual(PERFIL_CAR_VACIO);
    expect(p).not.toBe(PERFIL_CAR_VACIO);
    expect(Object.isFrozen(p)).toBe(false);
    expect(Object.isFrozen(PERFIL_CAR_VACIO)).toBe(true);
  });

  it.each([
    ['JSON dañado', '{no'],
    ['otra forma', JSON.stringify({ titulos: 'maestria' })],
    ['título desconocido', JSON.stringify({ ...LLENO, titulos: ['licenciatura'] })],
    ['horas negativas', JSON.stringify({ ...LLENO, horasEducacionInformal: -1 })],
    ['días faltantes', JSON.stringify({ ...LLENO, diasAdicionales: { profesional: 1 } })],
  ])('perfil inválido (%s) → PERFIL_CAR_VACIO', (_n, crudo) => {
    expect(cargarPerfilCar(memoria({ [CLAVE_PERFIL_CAR]: crudo }))).toEqual(PERFIL_CAR_VACIO);
  });

  it('con el almacén bloqueado, carga vacío y guardar no lanza', () => {
    expect(cargarPerfilCar(bloqueado)).toEqual(PERFIL_CAR_VACIO);
    expect(() => guardarPerfilCar(bloqueado, LLENO)).not.toThrow();
    expect(cargarEmpleoElegido(bloqueado)).toBeNull();
    expect(() => guardarEmpleoElegido(bloqueado, 251107)).not.toThrow();
    expect(() => borrarEmpleoElegido(bloqueado)).not.toThrow();
  });

  it('ida y vuelta del empleo elegido', () => {
    const m = memoria();
    expect(cargarEmpleoElegido(m)).toBeNull();
    guardarEmpleoElegido(m, 251107);
    expect(cargarEmpleoElegido(m)).toBe(251107);
    borrarEmpleoElegido(m);
    expect(cargarEmpleoElegido(m)).toBeNull();
    expect(m.datos.has(CLAVE_EMPLEO_ELEGIDO)).toBe(false);
  });

  it.each(['abc', '-3', '0', '1.5', '{}'])('empleo elegido inválido (%s) → null', (crudo) => {
    expect(cargarEmpleoElegido(memoria({ [CLAVE_EMPLEO_ELEGIDO]: crudo }))).toBeNull();
  });
});
