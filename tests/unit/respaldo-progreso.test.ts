import { describe, expect, it } from 'vitest';
import { crearRespaldo, leerRespaldo, restaurarLocal } from '../../src/lib/respaldo-progreso';
import { abrirProgreso, respaldoMemoria, type Intento, type ResultadoDiagnostico } from '../../src/lib/progreso';
import { calcularMemoria, memoriaDe } from '../../src/lib/memoria';
import { crearPlanificador } from '../../src/lib/repaso';
import { PAQUETE } from '@concurso/paquete';

const intento = (n: number): Intento => ({
  preguntaId: `pedagogico/p-${n}`,
  componente: 'pedagogico',
  opcion: 'a',
  correcta: true,
  fecha: '2026-12-20',
  instante: 1000 + n,
  modo: 'practica',
});
const diagnostico: ResultadoDiagnostico = {
  sesion: 's1',
  fecha: '2026-12-20',
  instante: 5,
  porComponente: [{ componente: 'pedagogico', correctas: 3, total: 5 }],
};
const abrir = () => {
  const r = respaldoMemoria();
  return abrirProgreso({ respaldo: () => r });
};
const almacenLocal = (inicial: Record<string, string> = {}) => {
  const m = new Map(Object.entries(inicial));
  return { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => void m.set(k, v) };
};
const AHORA = new Date('2026-12-25T15:00:00Z');

describe('respaldo del progreso en un archivo', () => {
  // El texto está escrito a mano, como lo guardaba el sitio antes de la entrega 7.
  it('una copia de antes de la entrega 7 se carga completa y alimenta la memoria', async () => {
    const respuesta = (id: string, correcta: boolean, instante: number) => ({
      preguntaId: `pedagogico/${id}`,
      componente: 'pedagogico',
      opcion: 'b',
      correcta,
      fecha: '2026-12-20',
      instante,
      modo: 'practica',
    });
    const intentos = [respuesta('p-1', true, 1001), respuesta('p-2', false, 1002), respuesta('p-3', true, 1003)];
    const tarjeta = (await crearPlanificador()).calificar(undefined, 'bien', AHORA);
    // En el archivo, las fechas de la tarjeta van como `{ "$fecha": "…" }`.
    const enArchivo = (v: unknown): unknown => {
      if (v instanceof Date) return { $fecha: v.toISOString() };
      if (!v || typeof v !== 'object') return v;
      return Object.fromEntries(Object.entries(v).map(([k, x]) => [k, enArchivo(x)]));
    };
    const leido = leerRespaldo(
      JSON.stringify({
        tipo: 'respaldo-progreso',
        concurso: 'cd',
        version: 1,
        creado: '2026-12-25T15:00:00.000Z',
        intentos,
        diagnosticos: [diagnostico],
        tarjetas: { 'pedagogico/t1': enArchivo(tarjeta) },
        local: {},
      })
    );
    if (!leido.ok) throw new Error(leido.motivo);
    const almacen = await abrir();
    await almacen.combinar(leido.datos);
    expect(almacen.intentos()).toEqual(intentos);
    expect(almacen.diagnosticos()).toEqual([diagnostico]);
    expect(almacen.tarjetas()).toEqual({ 'pedagogico/t1': tarjeta });

    const memoria = calcularMemoria(almacen.intentos(), '2026-12-25');
    expect(memoriaDe(memoria, 'pedagogico/p-1')).toMatchObject({ estado: 'repaso', escalon: 2, atraso: 2 });
    expect(memoriaDe(memoria, 'pedagogico/p-2')).toMatchObject({ estado: 'fallada' });
    expect(memoriaDe(memoria, 'pedagogico/p-3')).toMatchObject({ estado: 'repaso' });
  });

  it('va y vuelve entero a un dispositivo vacío, con las tarjetas listas para seguir', async () => {
    const plan = await crearPlanificador();
    const a = await abrir();
    await a.registrarIntentos([intento(1), intento(2)]);
    await a.registrarDiagnostico(diagnostico);
    const registro = plan.calificar(undefined, 'bien', AHORA);
    await a.guardarTarjeta('t1', registro);

    const texto = crearRespaldo(a, almacenLocal({ 'cd:calculo-rapido:v1': '{"nivel":2,"rondas":[]}' }), AHORA);
    const leido = leerRespaldo(texto);
    if (!leido.ok) throw new Error(leido.motivo);
    const b = await abrir();
    await b.combinar(leido.datos);
    expect(b.intentos()).toEqual(a.intentos());
    expect(b.diagnosticos()).toEqual(a.diagnosticos());
    expect(b.tarjetas()).toEqual(a.tarjetas());
    const manana = new Date('2026-12-28T15:00:00Z');
    expect(plan.calificar(b.tarjetas()['t1'], 'bien', manana)).toEqual(plan.calificar(registro, 'bien', manana));

    const local = almacenLocal();
    restaurarLocal(local, leido.datos.local);
    expect(local.getItem('cd:calculo-rapido:v1')).toBe('{"nivel":2,"rondas":[]}');
  });

  it('se une a lo que ya hay: cargarlo dos veces no duplica y no borra lo nuevo', async () => {
    const a = await abrir();
    await a.registrarIntentos([intento(1)]);
    await a.registrarDiagnostico(diagnostico);
    const leido = leerRespaldo(crearRespaldo(a, null, AHORA));
    if (!leido.ok) throw new Error(leido.motivo);
    const b = await abrir();
    await b.registrarIntentos([intento(3)]);
    await b.combinar(leido.datos);
    await b.combinar(leido.datos);
    expect(b.intentos().map((i) => i.preguntaId)).toEqual(['pedagogico/p-1', 'pedagogico/p-3']);
    expect(b.diagnosticos()).toHaveLength(1);
  });

  it('de una tarjeta repasada en los dos lados queda el repaso más reciente', async () => {
    const plan = await crearPlanificador();
    const vieja = plan.calificar(undefined, 'bien', AHORA);
    const nueva = plan.calificar(vieja, 'otra-vez', new Date('2026-12-30T15:00:00Z'));
    for (const [aqui, archivo] of [[vieja, nueva], [nueva, vieja]] as const) {
      const a = await abrir();
      await a.guardarTarjeta('t1', aqui);
      await a.combinar({ intentos: [], diagnosticos: [], tarjetas: { t1: archivo } });
      expect(a.tarjetas()['t1']).toEqual(nueva);
    }
  });

  it('lo que ya está en localStorage no se reemplaza, y solo entran las claves conocidas', () => {
    const local = almacenLocal({ 'cd:calculo-rapido:v1': 'mío' });
    restaurarLocal(local, { 'calculo-rapido:v1': 'ajeno', 'otra:v1': 'x' });
    expect(local.getItem('cd:calculo-rapido:v1')).toBe('mío');
    expect(local.getItem('cd:otra:v1')).toBeNull();
  });

  it('lleva el empleo elegido: entra donde no hay uno y no reemplaza el que haya', async () => {
    const clave = `${PAQUETE.almacen.prefijoClaves}:empleo-elegido:v1`;
    const leido = leerRespaldo(crearRespaldo(await abrir(), almacenLocal({ [clave]: '251107' }), AHORA));
    if (!leido.ok) throw new Error(leido.motivo);
    const vacio = almacenLocal();
    restaurarLocal(vacio, leido.datos.local);
    expect(vacio.getItem(clave)).toBe('251107');
    const conOtro = almacenLocal({ [clave]: '251159' });
    restaurarLocal(conOtro, leido.datos.local);
    expect(conOtro.getItem(clave)).toBe('251159');
    const viejo = almacenLocal();
    restaurarLocal(viejo, {});
    expect(viejo.getItem(clave)).toBeNull();
  });

  it('rechaza lo que no es un respaldo, es de otro concurso o de una versión futura', () => {
    expect(leerRespaldo('hola')).toEqual({ ok: false, motivo: 'no-es-respaldo' });
    expect(leerRespaldo('{"a":1}')).toEqual({ ok: false, motivo: 'no-es-respaldo' });
    const base = { tipo: 'respaldo-progreso', version: 1, concurso: 'cd', intentos: [], tarjetas: {}, diagnosticos: [], local: {} };
    expect(leerRespaldo(JSON.stringify(base)).ok).toBe(true);
    expect(leerRespaldo(JSON.stringify({ ...base, concurso: 'car-2026' }))).toEqual({ ok: false, motivo: 'otro-concurso' });
    expect(leerRespaldo(JSON.stringify({ ...base, version: 2 }))).toEqual({ ok: false, motivo: 'version' });
  });

  it('las filas dañadas del archivo se descartan', () => {
    const r = leerRespaldo(JSON.stringify({ tipo: 'respaldo-progreso', version: 1, concurso: 'cd', intentos: [intento(1), { x: 1 }], tarjetas: { t: 3 }, diagnosticos: 'no' }));
    if (!r.ok) throw new Error(r.motivo);
    expect(r.datos).toEqual({ intentos: [intento(1)], tarjetas: {}, diagnosticos: [], local: {} });
  });
});
