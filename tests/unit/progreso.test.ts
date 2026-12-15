import 'fake-indexeddb/auto';
import { createStore, set } from 'idb-keyval';
import { describe, expect, it } from 'vitest';
import {
  abrirProgreso,
  CLAVES_PROGRESO,
  limpiarDiagnosticos,
  limpiarIntentos,
  limpiarTarjetas,
  NOMBRE_BD_PROGRESO,
  respaldoIndexedDB,
  type Intento,
  type RegistroTarjeta,
  type ResultadoDiagnostico,
  type RespaldoProgreso,
} from '../../src/lib/progreso';

describe('NOMBRE_BD_PROGRESO', () => {
  it('con el paquete docente es el almacén que ya usan los usuarios', () => {
    expect(NOMBRE_BD_PROGRESO).toBe('cd-progreso');
  });
});

const intento1: Intento = {
  preguntaId: 'lectura-critica/p1',
  componente: 'lectura-critica',
  opcion: 'a',
  correcta: true,
  fecha: '2026-11-20',
  instante: 1000,
  modo: 'practica',
};

const intento2: Intento = {
  preguntaId: 'lectura-critica/p2',
  componente: 'lectura-critica',
  opcion: 'b',
  correcta: false,
  fecha: '2026-11-20',
  instante: 2000,
  modo: 'practica',
};

const diagnostico1: ResultadoDiagnostico = {
  sesion: 'diagnostico-1',
  fecha: '2026-11-20',
  instante: 3000,
  porComponente: [
    { componente: 'lectura-critica', correctas: 1, total: 3 },
    { componente: 'pedagogico', correctas: 0, total: 3 },
  ],
};

const tarjetaValida: RegistroTarjeta = {
  estado: { dueAt: new Date('2026-11-25T12:00:00Z'), reps: 1 },
  primerRepaso: '2026-11-20',
};

describe('almacén de progreso en IndexedDB', () => {
  it('ida y vuelta: lo registrado se lee al reabrir', async () => {
    const bd = 'bd-ida-vuelta';
    const a1 = await abrirProgreso({ respaldo: () => respaldoIndexedDB(bd) });
    expect(a1.persistente).toBe(true);

    await a1.registrarIntentos([intento1, intento2]);
    expect(a1.intentos()).toEqual([intento1, intento2]);

    const a2 = await abrirProgreso({ respaldo: () => respaldoIndexedDB(bd) });
    expect(a2.persistente).toBe(true);
    expect(a2.intentos()).toEqual([intento1, intento2]);
  });

  it('dos pestañas no pierden intentos al escribir concurrentemente', async () => {
    const bd = 'bd-pestanas';
    const p1 = await abrirProgreso({ respaldo: () => respaldoIndexedDB(bd) });
    const p2 = await abrirProgreso({ respaldo: () => respaldoIndexedDB(bd) });

    await p1.registrarIntentos([intento1]);
    await p2.registrarIntentos([intento2]);

    const p3 = await abrirProgreso({ respaldo: () => respaldoIndexedDB(bd) });
    const ordenados = [...p3.intentos()].sort((a, b) => a.instante - b.instante);
    expect(ordenados).toEqual([intento1, intento2]);
  });

  it('guardar una tarjeta conserva dueAt como Date', async () => {
    const bd = 'bd-tarjetas';
    const a1 = await abrirProgreso({ respaldo: () => respaldoIndexedDB(bd) });
    await a1.guardarTarjeta('t1', tarjetaValida);

    const a2 = await abrirProgreso({ respaldo: () => respaldoIndexedDB(bd) });
    const guardada = a2.tarjetas()['t1'];
    expect(guardada).toBeDefined();
    expect(guardada.estado.dueAt).toBeInstanceOf(Date);
    expect(guardada.estado.dueAt.getTime()).toBe(tarjetaValida.estado.dueAt.getTime());
  });

  it('respaldo que lanza al crearse usa memoria', async () => {
    const a = await abrirProgreso({
      respaldo: () => {
        throw new Error('Fallo al crear store');
      },
    });
    expect(a.persistente).toBe(false);
    await a.registrarIntentos([intento1]);
    expect(a.intentos()).toEqual([intento1]);
  });

  it('respaldo que rechaza al leer usa memoria', async () => {
    const fallo: RespaldoProgreso = {
      async leer() {
        throw new Error('Fallo de lectura');
      },
      async actualizar() {},
      async borrar() {},
    };
    const a = await abrirProgreso({ respaldo: () => fallo });
    expect(a.persistente).toBe(false);
  });

  it('respaldo que nunca responde usa memoria tras la espera', async () => {
    const colgado: RespaldoProgreso = {
      leer() {
        return new Promise(() => {});
      },
      async actualizar() {},
      async borrar() {},
    };
    const a = await abrirProgreso({ respaldo: () => colgado, esperaMs: 50 });
    expect(a.persistente).toBe(false);
  });

  it('escritura que falla pasa a memoria sin lanzar', async () => {
    const fallaActualizar: RespaldoProgreso = {
      async leer() {
        return [];
      },
      async actualizar() {
        throw new Error('Fallo al persistir');
      },
      async borrar() {},
    };
    const a = await abrirProgreso({ respaldo: () => fallaActualizar });
    expect(a.persistente).toBe(true);

    await expect(a.registrarIntentos([intento1])).resolves.not.toThrow();
    expect(a.persistente).toBe(false);
    expect(a.intentos()).toEqual([intento1]);
  });

  it('datos dañados conservan los registros válidos', () => {
    expect(
      limpiarIntentos([intento1, { basura: 1 }, 'x', { ...intento1, modo: 'otro' }])
    ).toEqual([intento1]);
    expect(limpiarIntentos('{')).toEqual([]);
    // Los registros de las pruebas y del cuestionario conviven con los de la práctica.
    const deCuestionario = { ...intento1, modo: 'cuestionario', sesion: 'c-1' };
    const deSimulacro = { ...intento1, modo: 'simulacro', sesion: 's-1' };
    expect(limpiarIntentos([intento1, deSimulacro, deCuestionario])).toEqual([
      intento1,
      deSimulacro,
      deCuestionario,
    ]);

    expect(
      limpiarTarjetas({
        a: tarjetaValida,
        b: { estado: { dueAt: 'ayer' }, primerRepaso: '2026-11-20' },
      })
    ).toEqual({ a: tarjetaValida });
    expect(limpiarTarjetas(null)).toEqual({});
  });

  it('escribir sobre datos dañados descarta los inválidos', async () => {
    const bd = 'bd-danados';
    const store = createStore(bd, 'datos');
    await set(CLAVES_PROGRESO.intentos, [intento1, 'registro-danado'], store);

    const a1 = await abrirProgreso({ respaldo: () => respaldoIndexedDB(bd) });
    expect(a1.intentos()).toEqual([intento1]);

    await a1.registrarIntentos([intento2]);

    const a2 = await abrirProgreso({ respaldo: () => respaldoIndexedDB(bd) });
    expect(a2.intentos()).toEqual([intento1, intento2]);
  });

  it('borrarTodo deja todo vacío al reabrir', async () => {
    const bd = 'bd-borrar';
    const a1 = await abrirProgreso({ respaldo: () => respaldoIndexedDB(bd) });
    await a1.registrarIntentos([intento1]);
    await a1.guardarTarjeta('t1', tarjetaValida);

    await a1.borrarTodo();
    expect(a1.intentos()).toEqual([]);
    expect(a1.tarjetas()).toEqual({});

    const a2 = await abrirProgreso({ respaldo: () => respaldoIndexedDB(bd) });
    expect(a2.intentos()).toEqual([]);
    expect(a2.tarjetas()).toEqual({});
  });

  it('borrarTodo también vacía IndexedDB si la sesión empezó en memoria por una lectura colgada', async () => {
    const bd = 'bd-borrar-colgada';
    const previo = await abrirProgreso({ respaldo: () => respaldoIndexedDB(bd) });
    await previo.registrarIntentos([intento1]);
    await previo.guardarTarjeta('t1', tarjetaValida);

    // La lectura no responde a tiempo, pero el almacén sigue ahí: al borrar hay que vaciarlo igual.
    const real = respaldoIndexedDB(bd);
    const lento: RespaldoProgreso = { ...real, leer: () => new Promise(() => {}) };
    const a = await abrirProgreso({ respaldo: () => lento, esperaMs: 50 });
    expect(a.persistente).toBe(false);
    await expect(a.borrarTodo()).resolves.toBeUndefined();

    const despues = await abrirProgreso({ respaldo: () => respaldoIndexedDB(bd) });
    expect(despues.intentos()).toEqual([]);
    expect(despues.tarjetas()).toEqual({});
  });

  it('el resultado del diagnóstico se guarda y se lee al reabrir', async () => {
    const bd = 'bd-diagnostico';
    const a1 = await abrirProgreso({ respaldo: () => respaldoIndexedDB(bd) });
    expect(a1.diagnosticos()).toEqual([]);
    await a1.registrarDiagnostico(diagnostico1);
    expect(a1.diagnosticos()).toEqual([diagnostico1]);

    const a2 = await abrirProgreso({ respaldo: () => respaldoIndexedDB(bd) });
    expect(a2.diagnosticos()).toEqual([diagnostico1]);
  });

  it('resultados de diagnóstico dañados se descartan sin perder los válidos', () => {
    const fila = diagnostico1.porComponente[0];
    expect(
      limpiarDiagnosticos([
        diagnostico1,
        { ...diagnostico1, porComponente: [{ ...fila, correctas: 4, total: 3 }] },
        { ...diagnostico1, porComponente: [{ ...fila, total: 0, correctas: 0 }] },
        { ...diagnostico1, porComponente: [{ ...fila, componente: 'otro' }] },
        { ...diagnostico1, fecha: 'ayer' },
        'x',
      ])
    ).toEqual([diagnostico1]);
    expect(limpiarDiagnosticos({ a: 1 })).toEqual([]);
  });

  it('guardar el diagnóstico con la escritura rota pasa a memoria sin lanzar', async () => {
    const fallaActualizar: RespaldoProgreso = {
      async leer() {
        return undefined;
      },
      async actualizar() {
        throw new Error('Fallo al persistir');
      },
      async borrar() {},
    };
    const a = await abrirProgreso({ respaldo: () => fallaActualizar });
    await expect(a.registrarDiagnostico(diagnostico1)).resolves.toBeUndefined();
    expect(a.persistente).toBe(false);
    expect(a.diagnosticos()).toEqual([diagnostico1]);
  });

  it('borrarTodo también borra los resultados del diagnóstico', async () => {
    const bd = 'bd-borrar-diagnostico';
    const a1 = await abrirProgreso({ respaldo: () => respaldoIndexedDB(bd) });
    await a1.registrarDiagnostico(diagnostico1);
    await a1.borrarTodo();
    expect(a1.diagnosticos()).toEqual([]);

    const a2 = await abrirProgreso({ respaldo: () => respaldoIndexedDB(bd) });
    expect(a2.diagnosticos()).toEqual([]);
  });

  it('borrarTodo no lanza si IndexedDB tampoco deja borrar', async () => {
    const roto: RespaldoProgreso = {
      leer: () => new Promise(() => {}),
      async actualizar() {},
      async borrar() {
        throw new Error('Fallo al borrar');
      },
    };
    const a = await abrirProgreso({ respaldo: () => roto, esperaMs: 50 });
    await expect(a.borrarTodo()).resolves.toBeUndefined();
    expect(a.intentos()).toEqual([]);

    const colgado: RespaldoProgreso = { ...roto, borrar: () => new Promise(() => {}) };
    const b = await abrirProgreso({ respaldo: () => colgado, esperaMs: 50 });
    await expect(b.borrarTodo()).resolves.toBeUndefined();
  });
});

describe('duracionMs del intento', () => {
  it('un intento con duracionMs sobrevive a limpiarIntentos, uno sin el campo también', () => {
    const con = { ...intento1, duracionMs: 42000 };
    expect(limpiarIntentos([con, intento2])).toEqual([con, intento2]);
  });
  it('un intento con duracionMs negativo o decimal se descarta', () => {
    expect(limpiarIntentos([{ ...intento1, duracionMs: -1 }, { ...intento2, duracionMs: 1.5 }])).toEqual([]);
  });
});
