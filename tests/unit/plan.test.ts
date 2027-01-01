import { describe, expect, it } from 'vitest';
import { sugerirPlan, textoCuentaRegresiva, type EntradaPlan } from '../../src/lib/plan';
import { porcentajeDiagnostico, type Dominio } from '../../src/lib/dominio';
import { COMPONENTES_PRACTICA, type ComponentePractica } from '../../src/lib/esquemas';
import { fechaColombia } from '../../src/lib/fechas';
import type { Ritmo } from '../../src/lib/ritmo';

function dominio(
  porc: Partial<Record<ComponentePractica, number>>
): Record<ComponentePractica, Dominio> {
  const r = {} as Record<ComponentePractica, Dominio>;
  for (const c of COMPONENTES_PRACTICA) {
    const p = porc[c];
    r[c] =
      p === undefined
        ? { estado: 'sin-datos', preguntas: 0 }
        : { estado: 'con-datos', porcentaje: p, aciertos: Math.round(p * 0.08), preguntas: 8 };
  }
  return r;
}

const todos = dominio({
  'lectura-critica': 80,
  'razonamiento-cuantitativo': 80,
  'competencias-blandas': 80,
  pedagogico: 80,
  disciplinar: 80,
});
const entradaVacia: EntradaPlan = {
  dominio: dominio({}),
  tarjetasPendientes: 0,
  hizoDiagnostico: false,
  ultimoSimulacro: null,
  hoyISO: '2026-11-21',
};
const conDiagnostico: EntradaPlan = { ...entradaVacia, hizoDiagnostico: true };
const todosConDatos: EntradaPlan = { ...conDiagnostico, dominio: todos };

describe('sugerirPlan', () => {
  it('sin diagnóstico lo primero es el diagnóstico', () => {
    expect(sugerirPlan(entradaVacia)[0]).toMatchObject({
      tipo: 'diagnostico',
      ruta: '/entrenar/diagnostico/',
    });
  });

  it('con tarjetas pendientes sugiere repaso y luego práctica', () => {
    const acciones = sugerirPlan({ ...conDiagnostico, tarjetasPendientes: 12 });
    expect(acciones.map((a) => a.tipo)).toEqual(['repaso', 'practica']);
    expect(acciones[0].texto).toBe('Repasa 12 tarjetas.');
  });

  it('una sola tarjeta va en singular', () => {
    expect(sugerirPlan({ ...conDiagnostico, tarjetasPendientes: 1 })[0].texto).toBe(
      'Repasa 1 tarjeta.'
    );
  });

  it('practica primero el componente sin datos', () => {
    const e = {
      ...conDiagnostico,
      dominio: dominio({
        'lectura-critica': 90,
        'razonamiento-cuantitativo': 90,
        'competencias-blandas': 90,
        disciplinar: 90,
      }),
    };
    const a = sugerirPlan(e).find((x) => x.tipo === 'practica');
    expect(a?.componente).toBe('pedagogico');
    expect(a?.ruta).toBe('/entrenar/practica/pedagogico/');
    expect(a?.texto).toBe('Practica Pedagogía y normativa: aún no hay datos suficientes.');
  });

  it('entre los sin datos practica el de menor porcentaje en el diagnóstico (R8)', () => {
    const e: EntradaPlan = {
      ...conDiagnostico,
      diagnostico: {
        'lectura-critica': 75,
        'razonamiento-cuantitativo': 100,
        'competencias-blandas': 25,
        pedagogico: 50,
      },
    };
    const a = sugerirPlan(e).find((x) => x.tipo === 'practica');
    expect(a?.componente).toBe('competencias-blandas');
    expect(a?.ruta).toBe('/entrenar/practica/competencias-blandas/');
    expect(a?.texto).toBe('Practica Competencias blandas: en el diagnóstico acertaste 25 %.');
  });

  it('los sin datos que no salieron en el diagnóstico van después, en su orden', () => {
    const e: EntradaPlan = {
      ...conDiagnostico,
      dominio: dominio({ 'competencias-blandas': 90 }),
      diagnostico: { disciplinar: 100 },
    };
    const a = sugerirPlan(e).find((x) => x.tipo === 'practica');
    expect(a?.componente).toBe('disciplinar');
    expect(a?.texto).toBe('Practica Disciplinar: Lengua Castellana: en el diagnóstico acertaste 100 %.');

    const sinNinguno = sugerirPlan({ ...e, diagnostico: {} }).find((x) => x.tipo === 'practica');
    expect(sinNinguno?.componente).toBe('lectura-critica');
    expect(sinNinguno?.texto).toBe('Practica Lectura crítica: aún no hay datos suficientes.');
  });

  it('un componente omitido por completo en el diagnóstico va primero, con 0 % (R1 de residuales)', () => {
    const diagnostico = porcentajeDiagnostico(
      [],
      [
        {
          sesion: 'd-1',
          fecha: '2026-11-20',
          instante: 10,
          porComponente: [
            { componente: 'lectura-critica', correctas: 1, total: 3 },
            { componente: 'razonamiento-cuantitativo', correctas: 2, total: 3 },
            { componente: 'competencias-blandas', correctas: 3, total: 3 },
            { componente: 'pedagogico', correctas: 1, total: 3 },
            { componente: 'disciplinar', correctas: 0, total: 3 },
          ],
        },
      ]
    );
    const a = sugerirPlan({ ...conDiagnostico, diagnostico }).find((x) => x.tipo === 'practica');
    expect(a?.componente).toBe('disciplinar');
    expect(a?.texto).toBe('Practica Disciplinar: Lengua Castellana: en el diagnóstico acertaste 0 %.');
  });

  it('el diagnóstico de un componente con datos no cambia la regla de menor dominio', () => {
    const e = {
      ...todosConDatos,
      dominio: dominio({ ...Object.fromEntries(COMPONENTES_PRACTICA.map((c) => [c, 80])), pedagogico: 60 }),
      diagnostico: { 'lectura-critica': 0 },
    };
    expect(sugerirPlan(e).find((x) => x.tipo === 'practica')?.componente).toBe('pedagogico');
  });

  it('con todos los datos practica el de menor dominio', () => {
    const e = { ...todosConDatos, dominio: dominio({ ...Object.fromEntries(COMPONENTES_PRACTICA.map((c) => [c, 80])), 'razonamiento-cuantitativo': 40 }) };
    const a = sugerirPlan(e).find((x) => x.tipo === 'practica');
    expect(a?.componente).toBe('razonamiento-cuantitativo');
    expect(a?.texto).toBe('Practica Razonamiento cuantitativo: es tu componente con menos dominio.');
  });

  it('en empate de dominio gana el primero en orden', () => {
    expect(sugerirPlan(todosConDatos).find((x) => x.tipo === 'practica')?.componente).toBe(
      'lectura-critica'
    );
  });

  it('sin simulacro previo y con todo con datos sugiere simulacro', () => {
    expect(sugerirPlan(todosConDatos).find((x) => x.tipo === 'simulacro')).toMatchObject({
      texto: 'Haz un simulacro cronometrado.',
      ruta: '/entrenar/simulacro/',
    });
  });

  it('no sugiere simulacro si falta un componente con datos', () => {
    const e = { ...conDiagnostico, dominio: dominio({ 'lectura-critica': 80 }) };
    expect(sugerirPlan(e).some((a) => a.tipo === 'simulacro')).toBe(false);
  });

  it('el simulacro vuelve a los 14 días, no antes', () => {
    expect(
      sugerirPlan({ ...todosConDatos, ultimoSimulacro: '2026-11-10' }).some((a) => a.tipo === 'simulacro')
    ).toBe(false);
    expect(
      sugerirPlan({ ...todosConDatos, ultimoSimulacro: '2026-11-07' }).some((a) => a.tipo === 'simulacro')
    ).toBe(true);
  });

  it('sugiere un cuestionario del eje por repasar, después de la práctica', () => {
    const e: EntradaPlan = {
      ...todosConDatos,
      ultimoSimulacro: '2026-11-20',
      ejeARepasar: { componente: 'pedagogico', id: 'ofimatica', nombre: 'Ofimática' },
    };
    const acciones = sugerirPlan(e);
    expect(acciones.map((a) => a.tipo)).toEqual(['practica', 'cuestionario']);
    expect(acciones[1]).toMatchObject({
      texto: 'Haz un cuestionario de Ofimática.',
      ruta: '/entrenar/cuestionario/?componente=pedagogico&eje=ofimatica',
    });
  });
});

describe('textoCuentaRegresiva', () => {
  it('cuenta los días hasta el inicio de la ventana', () => {
    expect(textoCuentaRegresiva('2026-11-21', '2027-08-01')).toBe(
      'Faltan 253 días para el inicio de la ventana estimada del examen (1 de agosto de 2027; estimación no oficial).'
    );
  });

  it('usa el día de Colombia, no el de UTC', () => {
    // 03:00 UTC del 21 son las 22:00 del 20 en Bogotá.
    const hoy = fechaColombia(new Date('2026-11-21T03:00:00Z'));
    expect(textoCuentaRegresiva(hoy, '2027-08-01')).toContain('Faltan 254 días');
  });

  it('singular, hoy y ya empezó', () => {
    expect(textoCuentaRegresiva('2027-07-31', '2027-08-01')).toMatch(/^Falta 1 día /);
    expect(textoCuentaRegresiva('2027-08-01', '2027-08-01')).toBe(
      'Hoy empieza la ventana estimada del examen (estimación no oficial).'
    );
    expect(textoCuentaRegresiva('2027-08-02', '2027-08-01')).toBe(
      'Ya empezó la ventana estimada del examen (estimación no oficial).'
    );
  });
});

function ritmos(min: Partial<Record<ComponentePractica, number>>): Record<ComponentePractica, Ritmo> {
  const r = {} as Record<ComponentePractica, Ritmo>;
  for (const c of COMPONENTES_PRACTICA) {
    const m = min[c];
    r[c] =
      m === undefined
        ? { estado: 'sin-datos', mediciones: 0 }
        : { estado: 'con-datos', minutosPorPregunta: m, mediciones: 6 };
  }
  return r;
}

describe('sugerirPlan: velocidad', () => {
  const base: EntradaPlan = { ...todosConDatos, ultimoSimulacro: '2026-11-20', meta: 2 };
  const velocidad = (e: EntradaPlan) => sugerirPlan(e).filter((a) => a.tipo === 'velocidad');

  it('razonamiento cuantitativo lento con cálculo rápido lleva al cálculo rápido', () => {
    const v = velocidad({ ...base, calculoRapido: true, ritmo: ritmos({ 'razonamiento-cuantitativo': 3 }) });
    expect(v).toHaveLength(1);
    expect(v[0].ruta).toBe('/entrenar/calculo-rapido/');
    expect(v[0].texto).toBe('Haz una ronda de cálculo rápido: vas a 3 min por pregunta y la meta es 2.');
  });

  it('sin cálculo rápido lleva a un cuestionario con tiempo', () => {
    const v = velocidad({ ...base, ritmo: ritmos({ 'razonamiento-cuantitativo': 3.1 }) });
    expect(v[0].ruta).toBe('/entrenar/cuestionario/?componente=razonamiento-cuantitativo&modo=prueba');
    expect(v[0].texto).toBe(
      'Haz un cuestionario con tiempo de Razonamiento cuantitativo: vas a 3,1 min por pregunta y la meta es 2.'
    );
  });

  it('otro componente lento lleva al cuestionario aunque haya cálculo rápido', () => {
    const v = velocidad({ ...base, calculoRapido: true, ritmo: ritmos({ pedagogico: 4 }) });
    expect(v[0].ruta).toBe('/entrenar/cuestionario/?componente=pedagogico&modo=prueba');
  });

  it('con dos componentes sobre la meta sale una sola acción, la del más lento', () => {
    const v = velocidad({
      ...base,
      calculoRapido: true,
      ritmo: ritmos({ 'razonamiento-cuantitativo': 3, pedagogico: 5 }),
    });
    expect(v).toHaveLength(1);
    expect(v[0].componente).toBe('pedagogico');
  });

  it('con todo bajo la meta, en la meta o sin datos no sale ninguna', () => {
    expect(velocidad({ ...base, ritmo: ritmos({ pedagogico: 1.5, disciplinar: 2 }) })).toHaveLength(0);
    expect(velocidad({ ...base, ritmo: ritmos({}) })).toHaveLength(0);
    expect(velocidad(base)).toHaveLength(0);
  });

  it('con una meta de cero o negativa no sale ninguna', () => {
    expect(velocidad({ ...base, meta: 0, ritmo: ritmos({ pedagogico: 4 }) })).toHaveLength(0);
    expect(velocidad({ ...base, meta: -1, ritmo: ritmos({ pedagogico: 4 }) })).toHaveLength(0);
  });

  it('va después de la práctica', () => {
    const tipos = sugerirPlan({ ...base, ritmo: ritmos({ pedagogico: 4 }) }).map((a) => a.tipo);
    expect(tipos.indexOf('velocidad')).toBe(tipos.indexOf('practica') + 1);
  });
});
