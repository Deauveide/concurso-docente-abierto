import { describe, expect, it } from 'vitest';
import { crearAzar } from '../../src/lib/azar';
import type { BancoComponente, PreguntaPublica } from '../../src/lib/banco';
import { COMPONENTES_PRACTICA, type ComponentePractica } from '../../src/lib/esquemas';
import { seleccionDeDireccion } from '../../src/islands/Cuestionario';
import {
  consultaDeEjes,
  disponibles,
  filtrarBancos,
  seleccionarCuestionario,
} from '../../src/lib/cuestionario';

function pregunta(
  id: string,
  componente: ComponentePractica,
  ejes: string[],
  caso: string | null = null
): PreguntaPublica {
  return {
    id,
    titulo: id,
    componente,
    caso,
    enunciado: 'Enunciado de prueba',
    opciones: [
      { id: 'a', texto: 'A', justificacion: 'Justificación A' },
      { id: 'b', texto: 'B', justificacion: 'Justificación B' },
      { id: 'c', texto: 'C', justificacion: 'Justificación C' },
    ],
    clave: 'a',
    dificultad: 1,
    ejes,
    contextos: [],
    leccion: null,
    fuentes: [],
    procedencia: { estado: 'borrador', elaborado_con: 'ia', verificado_en: null },
  };
}

function casoPublico(id: string) {
  return {
    id,
    titulo: id,
    texto: 'Texto del caso',
    atribucion: null,
    contextos: [],
    fuentes: [],
    procedencia: { estado: 'borrador' as const, elaborado_con: 'ia' as const, verificado_en: null },
  };
}

function banco(componente: ComponentePractica, preguntas: PreguntaPublica[]): BancoComponente {
  const casos: BancoComponente['casos'] = {};
  for (const p of preguntas) if (p.caso) casos[p.caso] = casoPublico(p.caso);
  return { componente, area: 'comun', preguntas, casos };
}

const bancos: BancoComponente[] = [
  banco('lectura-critica', [
    pregunta('lc/1', 'lectura-critica', ['lectura-critica']),
    pregunta('lc/2', 'lectura-critica', ['lectura-critica']),
  ]),
  banco('pedagogico', [
    pregunta('pe/1', 'pedagogico', ['evaluacion-del-aprendizaje'], 'pe/caso'),
    pregunta('pe/2', 'pedagogico', ['planeacion-y-organizacion'], 'pe/caso'),
    pregunta('pe/3', 'pedagogico', ['planeacion-y-organizacion'], 'pe/caso-2'),
    pregunta('pe/4', 'pedagogico', ['planeacion-y-organizacion'], 'pe/caso-2'),
    pregunta('pe/5', 'pedagogico', ['evaluacion-del-aprendizaje', 'ofimatica']),
  ]),
];

function sueltas(n: number, componente: ComponentePractica): PreguntaPublica[] {
  return Array.from({ length: n }, (_, i) => pregunta(`${componente}/s${i}`, componente, []));
}

const bancosCon30 = [banco('lectura-critica', sueltas(15, 'lectura-critica')), banco('disciplinar', sueltas(15, 'disciplinar'))];
const bancosCon7 = [banco('lectura-critica', sueltas(4, 'lectura-critica')), banco('disciplinar', sueltas(3, 'disciplinar'))];
const bancosConCaso3 = [
  banco('pedagogico', [
    pregunta('pe/c1', 'pedagogico', [], 'pe/caso'),
    pregunta('pe/c2', 'pedagogico', [], 'pe/caso'),
    pregunta('pe/c3', 'pedagogico', [], 'pe/caso'),
    ...sueltas(8, 'pedagogico'),
  ]),
];

/** Todo caso que aparece trae todas sus preguntas. */
function idsDeCasoCompletos(seleccion: readonly PreguntaPublica[]): boolean {
  const todas = bancosConCaso3.flatMap((b) => b.preguntas);
  const casos = new Set(seleccion.map((p) => p.caso).filter((c): c is string => c !== null));
  for (const caso of casos) {
    const delCaso = todas.filter((p) => p.caso === caso).map((p) => p.id);
    if (!delCaso.every((id) => seleccion.some((p) => p.id === id))) return false;
  }
  return true;
}

describe('filtrarBancos', () => {
  it('deja solo los componentes elegidos', () => {
    expect(
      filtrarBancos(bancos, { componentes: ['lectura-critica'], ejes: {} }).map((b) => b.componente)
    ).toEqual(['lectura-critica']);
  });

  it('dentro de un componente deja las preguntas que comparten un eje con la selección', () => {
    const [pe] = filtrarBancos(bancos, {
      componentes: ['pedagogico'],
      ejes: { pedagogico: ['evaluacion-del-aprendizaje'] },
    });
    expect(pe.preguntas.every((p) => p.ejes.includes('evaluacion-del-aprendizaje'))).toBe(true);
    expect(pe.preguntas.map((p) => p.id)).toEqual(['pe/1', 'pe/5']);
  });

  it('un caso se conserva solo si le queda alguna pregunta', () => {
    const [pe] = filtrarBancos(bancos, {
      componentes: ['pedagogico'],
      ejes: { pedagogico: ['evaluacion-del-aprendizaje'] },
    });
    expect(Object.keys(pe.casos)).toEqual(['pe/caso']);
  });

  it('sin ejes elegidos deja todas las preguntas del componente', () => {
    const [pe] = filtrarBancos(bancos, { componentes: ['pedagogico'], ejes: { pedagogico: [] } });
    expect(pe.preguntas).toHaveLength(5);
  });
});

describe('seleccionarCuestionario', () => {
  it('toma tantas como se piden si hay suficientes', () => {
    expect(seleccionarCuestionario(bancosCon30, 20, crearAzar(1))).toHaveLength(20);
  });

  it('devuelve todas si hay menos de las pedidas', () => {
    expect(seleccionarCuestionario(bancosCon7, 20, crearAzar(1))).toHaveLength(7);
  });

  it('un caso con 3 preguntas nunca queda partido', () => {
    expect(idsDeCasoCompletos(seleccionarCuestionario(bancosConCaso3, 10, crearAzar(2)))).toBe(true);
    for (let semilla = 1; semilla <= 30; semilla++) {
      const seleccion = seleccionarCuestionario(bancosConCaso3, 10, crearAzar(semilla));
      expect(seleccion.length, `semilla ${semilla}`).toBeLessThanOrEqual(10);
      expect(idsDeCasoCompletos(seleccion), `semilla ${semilla}`).toBe(true);
    }
  });

  it('las preguntas de un caso van juntas y en orden', () => {
    const seleccion = seleccionarCuestionario(bancosConCaso3, 11, crearAzar(3)).map((p) => p.id);
    const i = seleccion.indexOf('pe/c1');
    expect(seleccion.slice(i, i + 3)).toEqual(['pe/c1', 'pe/c2', 'pe/c3']);
  });

  it('mezcla los componentes en orden aleatorio', () => {
    const seleccion = seleccionarCuestionario(bancosCon30, 30, crearAzar(5));
    const primeras = seleccion.slice(0, 15).map((p) => p.componente);
    expect(new Set(primeras).size).toBe(2);
  });
});

describe('disponibles', () => {
  it('cuenta las preguntas de los bancos', () => {
    expect(disponibles(bancos)).toBe(7);
    expect(disponibles([])).toBe(0);
  });
});

describe('seleccionDeDireccion', () => {
  it('componente y modo de prueba, sin eje', () => {
    expect(seleccionDeDireccion('?componente=pedagogico&modo=prueba')).toEqual({
      componentes: ['pedagogico'],
      ejes: {},
      modo: 'prueba',
    });
  });

  it('un eje inválido se ignora', () => {
    expect(seleccionDeDireccion('?componente=pedagogico&eje=inventado')).toEqual({
      componentes: ['pedagogico'],
      ejes: {},
      modo: null,
    });
  });

  it('un componente inválido da null', () => {
    expect(seleccionDeDireccion('?componente=inventado')).toBeNull();
    expect(seleccionDeDireccion('')).toBeNull();
  });

  it('con componente y eje válidos devuelve los dos', () => {
    expect(seleccionDeDireccion('?componente=pedagogico&eje=pedagogia-y-didactica')).toEqual({
      componentes: ['pedagogico'],
      ejes: { pedagogico: ['pedagogia-y-didactica'] },
      modo: null,
    });
  });

  it('varios ejes de varios componentes, en el orden de los componentes', () => {
    expect(
      seleccionDeDireccion('?ejes=pedagogico/pedagogia-y-didactica,competencias-blandas/etica')
    ).toEqual({
      componentes: COMPONENTES_PRACTICA.filter((c) => c === 'pedagogico' || c === 'competencias-blandas'),
      ejes: { pedagogico: ['pedagogia-y-didactica'], 'competencias-blandas': ['etica'] },
      modo: null,
    });
  });

  it('de una lista con ejes inventados y repetidos quedan los válidos, una vez', () => {
    expect(
      seleccionDeDireccion(
        '?ejes=pedagogico/inventado,nada/etica,,pedagogico,competencias-blandas/etica,competencias-blandas/etica'
      )
    ).toEqual({ componentes: ['competencias-blandas'], ejes: { 'competencias-blandas': ['etica'] }, modo: null });
  });

  it('una lista sin ningún eje válido se ignora: manda el componente, y sin él da null', () => {
    expect(seleccionDeDireccion('?ejes=x/y&componente=pedagogico&modo=prueba')).toEqual({
      componentes: ['pedagogico'],
      ejes: {},
      modo: 'prueba',
    });
    expect(seleccionDeDireccion('?ejes=x/y')).toBeNull();
  });
});

describe('consultaDeEjes', () => {
  const ejes = [
    { componente: 'competencias-blandas', id: 'etica' },
    { componente: 'pedagogico', id: 'pedagogia-y-didactica' },
    { componente: 'competencias-blandas', id: 'etica' },
  ];

  it('pone cada eje una vez', () => {
    expect(consultaDeEjes(ejes)).toBe('?ejes=competencias-blandas/etica,pedagogico/pedagogia-y-didactica');
  });

  it('lo que produce lo lee seleccionDeDireccion', () => {
    expect(seleccionDeDireccion(consultaDeEjes(ejes))?.ejes).toEqual({
      'competencias-blandas': ['etica'],
      pedagogico: ['pedagogia-y-didactica'],
    });
  });
});
