import { describe, expect, it } from 'vitest';
import { CLAVE_BUSQUEDA, cargarBusqueda, guardarBusqueda, type BusquedaGuardada } from '../lib/busqueda-almacen';

const VACIA: BusquedaGuardada = {
  nbc: null,
  filtro: { nivel: null, corporacion: null, departamento: null, vacantesMin: 0 },
};

const conFiltros: BusquedaGuardada = {
  nbc: 'ARQUITECTURA Y AFINES',
  filtro: { nivel: 'Profesional', corporacion: 'cvc', departamento: 'Valle del Cauca', vacantesMin: 2 },
};

function almacenCon(valor: string): Pick<Storage, 'getItem'> {
  const mapa = new Map<string, string>([[CLAVE_BUSQUEDA, valor]]);
  return { getItem: (k) => mapa.get(k) ?? null };
}

describe('busqueda-almacen', () => {
  it('la clave es exactamente car-2026:busqueda:v1, con el prefijo del paquete', () => {
    expect(CLAVE_BUSQUEDA).toBe('car-2026:busqueda:v1');
  });

  it('ida y vuelta con NBC y filtros', () => {
    const mapa = new Map<string, string>();
    guardarBusqueda({ setItem: (k, v) => void mapa.set(k, v) }, conFiltros);
    expect([...mapa.keys()]).toEqual([CLAVE_BUSQUEDA]);
    expect(cargarBusqueda({ getItem: (k) => mapa.get(k) ?? null })).toEqual(conFiltros);
  });

  it('sin clave devuelve la búsqueda vacía', () => {
    expect(cargarBusqueda({ getItem: () => null })).toEqual(VACIA);
  });

  it('JSON inválido devuelve la búsqueda vacía', () => {
    expect(cargarBusqueda(almacenCon('{'))).toEqual(VACIA);
  });

  it('una forma ajena devuelve la búsqueda vacía', () => {
    expect(cargarBusqueda(almacenCon('{"nbc":3}'))).toEqual(VACIA);
    expect(cargarBusqueda(almacenCon(JSON.stringify({ ...conFiltros, filtro: { ...conFiltros.filtro, vacantesMin: -1 } })))).toEqual(VACIA);
  });

  it('almacenamiento bloqueado: cargar devuelve vacía y guardar no lanza', () => {
    const bloqueado = () => {
      throw new Error('bloqueado');
    };
    expect(cargarBusqueda({ getItem: bloqueado })).toEqual(VACIA);
    expect(() => guardarBusqueda({ setItem: bloqueado }, conFiltros)).not.toThrow();
  });

  it('cada carga devuelve un objeto nuevo', () => {
    const a = cargarBusqueda({ getItem: () => null });
    a.filtro.vacantesMin = 9;
    expect(cargarBusqueda({ getItem: () => null }).filtro.vacantesMin).toBe(0);
  });
});
