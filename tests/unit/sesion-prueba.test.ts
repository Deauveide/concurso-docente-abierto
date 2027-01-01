import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { claveCalculo } from '../../src/lib/calculo-rapido';
import { claveCalculo as claveCalculoLigera } from '../../src/lib/clave-calculo';
import { claveCronometroOculto } from '../../src/lib/tiempo';
import { PAQUETE } from '@concurso/paquete';
import { COMPONENTES_PRACTICA } from '../../src/lib/esquemas';
import {
  borrarSesion,
  borrarSesiones,
  cargarSesion,
  claveSesion,
  guardarSesion,
  type SesionPrueba,
} from '../../src/lib/sesion-prueba';

const s: SesionPrueba = {
  modo: 'simulacro',
  id: 'simulacro-1',
  semilla: 42,
  inicio: 1_000,
  minutos: 80,
  preguntas: ['p1', 'p2'],
  respuestas: { p1: 'a' },
  actual: 1,
};

const vigentes = new Set(['p1', 'p2', 'p3']);

function almacenFalso(inicial?: Record<string, string>) {
  const mapa = new Map<string, string>(Object.entries(inicial ?? {}));
  return {
    mapa,
    getItem: (k: string) => mapa.get(k) ?? null,
    setItem: (k: string, v: string) => {
      mapa.set(k, v);
    },
    removeItem: (k: string) => {
      mapa.delete(k);
    },
  };
}

function con(valor: unknown, modo: SesionPrueba['modo'] = 'simulacro') {
  return almacenFalso({ [claveSesion(modo)]: JSON.stringify(valor) });
}

describe('claveSesion', () => {
  it('con el paquete docente conserva la clave del modo simulacro', () => {
    expect(claveSesion('simulacro')).toBe('cd:sesion-simulacro:v1');
  });

  it('usa una clave por modo', () => {
    expect(claveSesion('diagnostico')).toBe('cd:sesion-diagnostico:v1');
    expect(claveSesion('simulacro')).toBe('cd:sesion-simulacro:v1');
    expect(claveSesion('cuestionario')).toBe('cd:sesion-cuestionario:v1');
  });
});

describe('cargarSesion', () => {
  it('sin clave devuelve null', () => {
    expect(cargarSesion(almacenFalso(), 'simulacro', vigentes)).toBeNull();
  });

  it('JSON dañado devuelve null', () => {
    const a = almacenFalso({ [claveSesion('simulacro')]: '{' });
    expect(cargarSesion(a, 'simulacro', vigentes)).toBeNull();
  });

  it('forma ajena devuelve null', () => {
    expect(cargarSesion(con({ hola: 1 }), 'simulacro', vigentes)).toBeNull();
  });

  it('una sesión de otro modo guardada en la clave devuelve null', () => {
    expect(cargarSesion(con({ ...s, modo: 'diagnostico' }), 'simulacro', vigentes)).toBeNull();
  });

  it('almacén que lanza devuelve null', () => {
    const bloqueado: Pick<Storage, 'getItem'> = {
      getItem: () => {
        throw new DOMException('bloqueado', 'SecurityError');
      },
    };
    expect(cargarSesion(bloqueado, 'simulacro', vigentes)).toBeNull();
  });

  it('ida y vuelta', () => {
    const a = almacenFalso();
    guardarSesion(a, s);
    expect(cargarSesion(a, 'simulacro', vigentes)).toEqual(s);
  });

  it('descarta preguntas que ya no existen, con sus respuestas', () => {
    expect(
      cargarSesion(
        con({ ...s, preguntas: ['p1', 'p2', 'p3'], respuestas: { p2: 'a' }, actual: 2 }),
        'simulacro',
        new Set(['p1', 'p3'])
      )
    ).toMatchObject({ preguntas: ['p1', 'p3'], respuestas: {}, actual: 1 });
  });

  it('sin preguntas vigentes devuelve null', () => {
    expect(cargarSesion(con({ ...s, preguntas: ['p9'] }), 'simulacro', new Set(['p1']))).toBeNull();
  });

  it('acota la pregunta actual', () => {
    expect(cargarSesion(con({ ...s, actual: 7 }), 'simulacro', vigentes)?.actual).toBe(1);
    expect(cargarSesion(con({ ...s, actual: -3 }), 'simulacro', vigentes)?.actual).toBe(0);
  });

  it('una sesión sin límite de tiempo conserva minutos null', () => {
    expect(cargarSesion(con({ ...s, minutos: null }), 'simulacro', vigentes)?.minutos).toBeNull();
  });
});

describe('guardarSesion y borrarSesion', () => {
  it('guardar con setItem que lanza no lanza', () => {
    const lleno: Pick<Storage, 'setItem'> = {
      setItem: () => {
        throw new DOMException('lleno', 'QuotaExceededError');
      },
    };
    expect(() => guardarSesion(lleno, s)).not.toThrow();
  });

  it('borrar quita la sesión del modo', () => {
    const a = almacenFalso();
    guardarSesion(a, s);
    borrarSesion(a, 'simulacro');
    expect(cargarSesion(a, 'simulacro', vigentes)).toBeNull();
  });

  it('borrar con removeItem que lanza no lanza', () => {
    const bloqueado: Pick<Storage, 'removeItem'> = {
      removeItem: () => {
        throw new DOMException('bloqueado', 'SecurityError');
      },
    };
    expect(() => borrarSesion(bloqueado, 'simulacro')).not.toThrow();
  });
});

describe('borrarSesiones', () => {
  it('borra la sesión de cada modo y deja lo demás', () => {
    const a = almacenFalso({
      [claveSesion('diagnostico')]: '{}',
      [claveSesion('simulacro')]: '{}',
      [claveSesion('cuestionario')]: '{}',
      otra: 'x',
    });
    borrarSesiones(a);
    expect([...a.mapa.keys()]).toEqual(['otra']);
  });

  it('borra también las rondas a medias de cada componente y la de errores', () => {
    const claves = [...COMPONENTES_PRACTICA, 'errores'].map((c) => `cd:ronda-${c}:v1`);
    expect(claves).toHaveLength(6);
    const a = almacenFalso({ ...Object.fromEntries(claves.map((c) => [c, '{}'])), otra: 'x' });
    borrarSesiones(a);
    expect([...a.mapa.keys()]).toEqual(['otra']);
  });

  it('no lanza si el almacén está bloqueado', () => {
    const bloqueado = {
      removeItem: () => {
        throw new Error('bloqueado');
      },
    };
    expect(() => borrarSesiones(bloqueado)).not.toThrow();
  });
});

describe('tiempos de la sesión', () => {
  it('una sesión guardada sin tiempos carga sin error (guardada antes de esta entrega)', () => {
    const r = cargarSesion(con(s), 'simulacro', vigentes);
    expect(r).not.toBeNull();
    expect(r?.tiempos ?? {}).toEqual({});
  });
  it('con tiempos vacíos o con valores carga y los conserva', () => {
    expect(cargarSesion(con({ ...s, tiempos: {} }), 'simulacro', vigentes)?.tiempos).toEqual({});
    expect(cargarSesion(con({ ...s, tiempos: { p1: 4000 } }), 'simulacro', vigentes)?.tiempos).toEqual({ p1: 4000 });
  });
  it('quita los tiempos de preguntas que ya no están en el banco', () => {
    const r = cargarSesion(con({ ...s, tiempos: { p1: 4000, zzz: 9 } }), 'simulacro', vigentes);
    expect(r?.tiempos).toEqual({ p1: 4000 });
  });
  it('borrarSesiones borra también la preferencia del cronómetro', () => {
    const a = almacenFalso({ [claveCronometroOculto()]: '1', otra: 'x' });
    borrarSesiones(a);
    expect([...a.mapa.keys()]).toEqual(['otra']);
  });
  it('borrarSesiones borra también el progreso del cálculo rápido', () => {
    const a = almacenFalso({ [claveCalculo(PAQUETE.almacen.prefijoClaves)]: '{}', otra: 'x' });
    borrarSesiones(a);
    expect([...a.mapa.keys()]).toEqual(['otra']);
  });
});

describe('lo que carga la sesión de prueba', () => {
  it('no importa el generador del cálculo rápido: Prueba y Mi ruta no deben descargarlo', () => {
    const fuente = readFileSync('src/lib/sesion-prueba.ts', 'utf8');
    expect(fuente).not.toMatch(/from '\.\/calculo-rapido'/);
    expect(fuente).toMatch(/from '\.\/clave-calculo'/);
  });

  it('la clave del cálculo rápido es la misma desde los dos módulos', () => {
    expect(claveCalculoLigera('cd')).toBe(claveCalculo('cd'));
  });
});
