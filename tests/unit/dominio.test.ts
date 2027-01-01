import { describe, expect, it } from 'vitest';
import { calcularDominio, calcularDominioPorEje, porcentajeDiagnostico } from '../../src/lib/dominio';
import type { Intento, ResultadoDiagnostico } from '../../src/lib/progreso';
import type { ComponentePractica } from '../../src/lib/esquemas';

function i(
  id: string,
  correcta: boolean,
  instante: number,
  componente: ComponentePractica = 'lectura-critica',
  modo: Intento['modo'] = 'practica'
): Intento {
  return { preguntaId: id, componente, opcion: 'a', correcta, fecha: '2026-11-20', instante, modo };
}

const cuatroBienMas = ['p2', 'p3', 'p4', 'p5'].map((id, n) => i(id, true, 10 + n));

describe('calcularDominio', () => {
  it('sin intentos no hay datos en ningún componente', () => {
    expect(calcularDominio([])['pedagogico']).toEqual({ estado: 'sin-datos', preguntas: 0 });
  });

  it('con menos del mínimo de preguntas distintas no hay datos', () => {
    const cuatro = ['p1', 'p2', 'p3', 'p4'].map((id, n) => i(id, true, n));
    expect(calcularDominio(cuatro)['lectura-critica']).toEqual({ estado: 'sin-datos', preguntas: 4 });
  });

  it('con cinco preguntas calcula el porcentaje redondeado', () => {
    const cinco = [i('p1', false, 1), ...cuatroBienMas];
    expect(calcularDominio(cinco)['lectura-critica']).toEqual({
      estado: 'con-datos',
      porcentaje: 80,
      aciertos: 4,
      preguntas: 5,
    });
  });

  it('si repites una pregunta cuenta la respuesta más reciente', () => {
    const d = calcularDominio([i('p1', false, 1), i('p1', true, 2), ...cuatroBienMas]);
    expect(d['lectura-critica']).toMatchObject({ porcentaje: 100, preguntas: 5 });
  });

  it('ordena por instante, no por posición en el arreglo', () => {
    const d = calcularDominio([i('p1', true, 2), i('p1', false, 1), ...cuatroBienMas]);
    expect(d['lectura-critica']).toMatchObject({ porcentaje: 100 });
  });

  it('en un empate de instante gana el último del arreglo', () => {
    const bajas = cuatroBienMas.map((x) => ({ ...x, instante: 1 }));
    const d = calcularDominio([i('p1', true, 5), i('p1', false, 5), ...bajas]);
    expect(d['lectura-critica']).toMatchObject({ porcentaje: 80 });
  });

  it('solo cuentan las 20 preguntas más recientes', () => {
    const viejas = Array.from({ length: 25 }, (_, n) => i(`v${n}`, false, n));
    const nuevas = Array.from({ length: 20 }, (_, n) => i(`n${n}`, true, 100 + n));
    expect(calcularDominio([...viejas, ...nuevas])['lectura-critica']).toEqual({
      estado: 'con-datos',
      porcentaje: 100,
      aciertos: 20,
      preguntas: 20,
    });
  });

  it('no mezcla componentes', () => {
    const cincoDeLc = [i('p1', true, 1), ...cuatroBienMas];
    expect(calcularDominio(cincoDeLc)['pedagogico']).toEqual({ estado: 'sin-datos', preguntas: 0 });
  });

  it('todos los modos pesan igual', () => {
    const mezcla = [
      i('p1', true, 1, 'lectura-critica', 'diagnostico'),
      i('p2', true, 2, 'lectura-critica', 'diagnostico'),
      i('p3', true, 3, 'lectura-critica', 'practica'),
      i('p4', false, 4, 'lectura-critica', 'practica'),
      i('p5', false, 5, 'lectura-critica', 'simulacro'),
    ];
    expect(calcularDominio(mezcla)['lectura-critica']).toMatchObject({ porcentaje: 60 });
  });

  it('los intentos de preguntas que ya no existen cuentan por su componente', () => {
    const d = calcularDominio([i('borrada/x', true, 1), ...cuatroBienMas]);
    expect(d['lectura-critica']).toMatchObject({ preguntas: 5 });
  });

  it('acepta reglas propias', () => {
    const tres = [i('p1', true, 1), i('p2', true, 2), i('p3', false, 3)];
    expect(calcularDominio(tres, { ventana: 20, minimo: 3 })['lectura-critica']).toMatchObject({
      porcentaje: 67,
    });
  });
});

describe('calcularDominioPorEje', () => {
  const rc = (id: string, ok: boolean, t: number) =>
    i(`razonamiento-cuantitativo/${id}`, ok, t, 'razonamiento-cuantitativo');
  const idsA = ['a1', 'a2', 'a3', 'a4', 'a5'];
  const idsB = ['b1', 'b2', 'b3', 'b4', 'b5'];
  const mapa = new Map<string, readonly string[]>([
    ...idsA.map((id) => [`razonamiento-cuantitativo/${id}`, ['pensamiento-numerico']] as const),
    ...idsB.map((id) => [`razonamiento-cuantitativo/${id}`, ['razonamiento-matematico']] as const),
  ]);

  it('dos ejes con datos distintos no se mezclan', () => {
    const intentos = [
      ...idsA.map((id, n) => rc(id, false, n)),
      ...idsB.map((id, n) => rc(id, true, 10 + n)),
    ];
    const d = calcularDominioPorEje(intentos, mapa);
    expect(d['razonamiento-cuantitativo/pensamiento-numerico']).toEqual({
      estado: 'con-datos',
      porcentaje: 0,
      aciertos: 0,
      preguntas: 5,
    });
    expect(d['razonamiento-cuantitativo/razonamiento-matematico']).toEqual({
      estado: 'con-datos',
      porcentaje: 100,
      aciertos: 5,
      preguntas: 5,
    });
  });

  it('ignora preguntas que ya no existen y marca sin datos lo que no tiene intentos', () => {
    const d = calcularDominioPorEje([rc('borrada', false, 1)], mapa);
    expect(d['razonamiento-cuantitativo/pensamiento-numerico']).toEqual({
      estado: 'sin-datos',
      preguntas: 0,
    });
    expect(d['pedagogico/ofimatica']).toEqual({ estado: 'sin-datos', preguntas: 0 });
  });

  it('el mínimo de un eje es 3, o lo que tenga el banco si son 2', () => {
    const EJES = { a: 'evaluacion-del-aprendizaje', b: 'ofimatica', c: 'planeacion-y-organizacion' };
    const enElBanco = { a: 5, b: 2, c: 1 };
    const banco = new Map<string, readonly string[]>(
      (['a', 'b', 'c'] as const).flatMap((e) =>
        Array.from({ length: enElBanco[e] }, (_, n) => [`pedagogico/${e}${n}`, [EJES[e]]] as const)
      )
    );
    /** El dominio del eje tras responder una pregunta distinta por cada número: 1 bien, 0 mal. */
    const d = (e: 'a' | 'b' | 'c', respuestas: number[]) =>
      calcularDominioPorEje(
        respuestas.map((r, n) => i(`pedagogico/${e}${n}`, r === 1, n, 'pedagogico')),
        banco
      )[`pedagogico/${EJES[e]}`];

    expect(d('a', [1, 0])).toEqual({ estado: 'sin-datos', preguntas: 2 });
    expect(d('a', [1, 0, 1, 0])).toEqual({ estado: 'con-datos', porcentaje: 50, aciertos: 2, preguntas: 4 });
    expect(d('b', [1, 0])).toEqual({ estado: 'con-datos', porcentaje: 50, aciertos: 1, preguntas: 2 });
    expect(d('c', [0])).toEqual({ estado: 'sin-datos', preguntas: 1 });
  });

  it('una pregunta con varios ejes cuenta en cada uno', () => {
    const ids = ['x1', 'x2', 'x3', 'x4', 'x5'];
    const m = new Map<string, readonly string[]>(
      ids.map((id) => [`pedagogico/${id}`, ['ofimatica', 'planeacion-y-organizacion']] as const)
    );
    const intentos = ids.map((id, n) => i(`pedagogico/${id}`, n < 3, n, 'pedagogico'));
    const d = calcularDominioPorEje(intentos, m);
    expect(d['pedagogico/ofimatica']).toMatchObject({ porcentaje: 60 });
    expect(d['pedagogico/planeacion-y-organizacion']).toMatchObject({ porcentaje: 60 });
  });
});

describe('porcentajeDiagnostico', () => {
  const d = (
    id: string,
    correcta: boolean,
    instante: number,
    componente: ComponentePractica,
    sesion: string
  ): Intento => ({ ...i(id, correcta, instante, componente, 'diagnostico'), sesion });

  it('sin diagnóstico no hay porcentajes', () => {
    expect(porcentajeDiagnostico([i('p1', true, 1)])).toEqual({});
  });

  it('usa solo el diagnóstico más reciente, por componente', () => {
    const intentos = [
      d('v1', true, 1, 'lectura-critica', 'viejo'),
      d('v2', true, 2, 'pedagogico', 'viejo'),
      d('n1', true, 10, 'lectura-critica', 'nuevo'),
      d('n2', false, 11, 'lectura-critica', 'nuevo'),
      d('n3', false, 12, 'lectura-critica', 'nuevo'),
      d('n4', false, 13, 'pedagogico', 'nuevo'),
      i('p9', true, 20, 'pedagogico', 'practica'),
    ];
    expect(porcentajeDiagnostico(intentos)).toEqual({ 'lectura-critica': 33, pedagogico: 0 });
  });

  // Revisión de residuales, R1: la pantalla de resultado divide entre el total, con las omitidas.
  const registro = (
    sesion: string,
    instante: number,
    porComponente: ResultadoDiagnostico['porComponente']
  ): ResultadoDiagnostico => ({ sesion, fecha: '2026-11-20', instante, porComponente });

  it('con el resultado guardado divide entre el total: 1 de 3 con 2 omitidas es 33 %', () => {
    // Solo se guardan intentos de las respondidas: con ellos saldría 100 %.
    const intentos = [d('n1', true, 10, 'lectura-critica', 'nuevo')];
    expect(porcentajeDiagnostico(intentos)).toEqual({ 'lectura-critica': 100 });
    const guardados = [registro('nuevo', 10, [{ componente: 'lectura-critica', correctas: 1, total: 3 }])];
    expect(porcentajeDiagnostico(intentos, guardados)).toEqual({ 'lectura-critica': 33 });
  });

  it('un componente con todas sus preguntas omitidas cuenta 0 %', () => {
    const guardados = [
      registro('nuevo', 10, [
        { componente: 'lectura-critica', correctas: 2, total: 3 },
        { componente: 'pedagogico', correctas: 0, total: 3 },
      ]),
    ];
    const intentos = [
      d('n1', true, 10, 'lectura-critica', 'nuevo'),
      d('n2', true, 10, 'lectura-critica', 'nuevo'),
    ];
    expect(porcentajeDiagnostico(intentos, guardados)).toEqual({ 'lectura-critica': 67, pedagogico: 0 });
    // Sin intentos del diagnóstico (todo omitido) también vale el resultado guardado.
    expect(porcentajeDiagnostico([], guardados)).toEqual({ 'lectura-critica': 67, pedagogico: 0 });
  });

  it('usa el resultado guardado más reciente', () => {
    const guardados = [
      registro('nuevo', 20, [{ componente: 'pedagogico', correctas: 1, total: 4 }]),
      registro('viejo', 5, [{ componente: 'pedagogico', correctas: 4, total: 4 }]),
    ];
    expect(porcentajeDiagnostico([], guardados)).toEqual({ pedagogico: 25 });
  });

  it('si un diagnóstico sin resultado guardado es más reciente, se calcula con sus intentos', () => {
    const guardados = [registro('viejo', 5, [{ componente: 'pedagogico', correctas: 0, total: 3 }])];
    const intentos = [d('n1', true, 30, 'pedagogico', 'nuevo')];
    expect(porcentajeDiagnostico(intentos, guardados)).toEqual({ pedagogico: 100 });
  });
});
