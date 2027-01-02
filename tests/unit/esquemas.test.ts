import { describe, expect, it } from 'vitest';
import {
  COMPONENTES_PRACTICA,
  crearEsquemas,
  esquemaCaso,
  esquemaFuente,
  esquemaLeccion,
  esquemaPregunta,
  esquemaTarjeta,
  validarCarpetaPieza,
  validarReglasPieza,
  validarReglasPregunta,
} from '../../src/lib/esquemas';
import { PAQUETE } from '@concurso/paquete';

const leccionMinima = {
  titulo: 'Cómo inscribirse',
  componente: 'tramite',
  fuentes: ['anexo-tecnico-2026'],
  estado: 'borrador',
  elaborado_con: 'ia',
  resumen: 'Pasos para inscribirse en el concurso.',
  orden: 1,
};

const preguntaBase = {
  titulo: 'Inferencia en un texto breve',
  componente: 'lectura-critica',
  enunciado: '¿Qué se concluye del texto?',
  opciones: [
    { id: 'a', texto: 'Uno', justificacion: 'Es correcta porque el texto lo afirma en el segundo párrafo.' },
    { id: 'b', texto: 'Dos', justificacion: 'Es incorrecta porque confunde un ejemplo con la tesis del autor.' },
    { id: 'c', texto: 'Tres', justificacion: 'Es incorrecta porque generaliza más de lo que dice el texto.' },
  ],
  clave: 'a',
  dificultad: 2,
  fuentes: ['anexo-tecnico-2026'],
  estado: 'borrador',
  elaborado_con: 'ia',
};

describe('esquemas de contenido', () => {
  it('acepta una lección mínima válida', () => {
    expect(esquemaLeccion.safeParse(leccionMinima).success).toBe(true);
  });

  it('rechaza una lección sin fuentes', () => {
    expect(esquemaLeccion.safeParse({ ...leccionMinima, fuentes: [] }).success).toBe(false);
  });

  it('rechaza un contexto desconocido', () => {
    expect(esquemaLeccion.safeParse({ ...leccionMinima, contextos: ['playa'] }).success).toBe(false);
  });

  it('exige fecha a una pieza verificada', () => {
    expect(validarReglasPieza({ estado: 'verificado-contra-fuente' })).toEqual([
      'Una pieza verificada necesita la fecha verificado_en',
    ]);
  });

  it('un borrador no exige fecha', () => {
    expect(validarReglasPieza({ estado: 'borrador' })).toEqual([]);
  });

  it('rechaza una fuente con URL inválida', () => {
    const fuente = {
      titulo: 'Anexo Técnico',
      tipo: 'anexo',
      emisor: 'CNSC',
      anio: 2026,
      url: 'no-es-una-url',
      consultado_en: '2026-11-20',
    };
    expect(esquemaFuente.safeParse(fuente).success).toBe(false);
  });

  it('una fuente solo admite enlaces http o https', () => {
    // Las URL de las fuentes se pintan como href y los aportes llegan por PR.
    const base = { titulo: 'Ley', tipo: 'ley', emisor: 'Congreso', anio: 1994, consultado_en: '2026-11-20' };
    expect(esquemaFuente.safeParse({ ...base, url: 'https://www.ejemplo.gov.co/ley' }).success).toBe(true);
    expect(esquemaFuente.safeParse({ ...base, url: 'http://www.ejemplo.gov.co/ley' }).success).toBe(true);
    for (const url of ['javascript:alert(1)', 'data:text/html,hola', 'ftp://ejemplo.org/ley', 'file:///c:/ley.pdf']) {
      expect(esquemaFuente.safeParse({ ...base, url }).success, url).toBe(false);
    }
  });

  it('una pregunta puede declarar su lección y sus atajos; los atajos solo llevan trucos y letras conocidos', () => {
    const leccion = 'aprende/lectura-critica/inferir';
    const con = (extra: object) => esquemaPregunta.safeParse({ ...preguntaBase, ...extra });
    expect(con({ leccion, atajos: { amable: 'b', precisa: 'a' } }).data).toMatchObject({
      leccion,
      atajos: { amable: 'b', precisa: 'a' },
    });
    expect(con({ atajos: { amable: 'z' } }).success).toBe(false);
    expect(con({ atajos: { otra: 'a' } }).success).toBe(false);
  });

  it('valida esquemas de pregunta, caso y tarjeta', () => {
    expect(esquemaPregunta.safeParse(preguntaBase).success).toBe(true);
    expect(
      esquemaPregunta.safeParse({ ...preguntaBase, opciones: preguntaBase.opciones.slice(0, 2) })
        .success
    ).toBe(false);
    expect(esquemaPregunta.safeParse({ ...preguntaBase, dificultad: 4 }).success).toBe(false);
    expect(esquemaPregunta.safeParse({ ...preguntaBase, componente: 'tramite' }).success).toBe(
      false
    );

    expect(validarReglasPregunta(preguntaBase)).toEqual([]);
    expect(validarReglasPregunta({ ...preguntaBase, clave: 'd' })).toEqual([
      'La clave "d" no está entre las opciones',
    ]);
    expect(
      validarReglasPregunta({
        ...preguntaBase,
        opciones: [preguntaBase.opciones[0], preguntaBase.opciones[0], preguntaBase.opciones[2]],
      })
    ).toEqual(['Ids de opción repetidos: a']);
    expect(
      validarReglasPregunta({
        ...preguntaBase,
        opciones: [
          preguntaBase.opciones[0],
          preguntaBase.opciones[1],
          { ...preguntaBase.opciones[2], texto: 'Ninguna de las anteriores' },
        ],
      })
    ).toEqual(['La opción c remite a otras opciones por su letra o como «las anteriores»']);
    expect(
      validarReglasPregunta({
        ...preguntaBase,
        opciones: [
          preguntaBase.opciones[0],
          preguntaBase.opciones[1],
          {
            ...preguntaBase.opciones[2],
            justificacion: 'Es incorrecta, igual que la opción B del caso.',
          },
        ],
      })
    ).toEqual(['La opción c remite a otras opciones por su letra o como «las anteriores»']);

    expect(
      esquemaTarjeta.safeParse({
        componente: 'pedagogico',
        anverso: '¿Qué reglamenta el Decreto 1290 de 2009?',
        reverso: 'La evaluación del aprendizaje y la promoción.',
        fuentes: ['anexo-tecnico-2026'],
        estado: 'borrador',
        elaborado_con: 'ia',
      }).success
    ).toBe(true);

    expect(
      esquemaCaso.safeParse({
        titulo: 'Caso',
        componente: 'pedagogico',
        texto: 'corto',
        fuentes: ['anexo-tecnico-2026'],
        estado: 'borrador',
        elaborado_con: 'ia',
      }).success
    ).toBe(false);
  });

  it('una pieza disciplinar sin área explícita no pasa: el esquema le pondría "comun" y saldría del banco', () => {
    const sinArea = { componente: 'disciplinar' };
    expect(validarCarpetaPieza('disciplinar/lengua-castellana/x', sinArea)).not.toEqual([]);
    // El esquema ya la rechaza: el área por omisión, "comun", no es un área del paquete.
    const resultado = esquemaPregunta.safeParse({ ...preguntaBase, componente: 'disciplinar' });
    expect(resultado.success).toBe(false);
    expect(resultado.error?.message).toContain('debe declarar su área');
    expect(validarCarpetaPieza('disciplinar/lengua-castellana/x', { componente: 'disciplinar', area: 'comun' })).not.toEqual(
      []
    );
    expect(
      validarCarpetaPieza('disciplinar/lengua-castellana/x', { componente: 'disciplinar', area: 'lengua-castellana' })
    ).toEqual([]);
    expect(validarCarpetaPieza('pedagogico/x', { componente: 'pedagogico' })).toEqual([]);
    expect(validarCarpetaPieza('pedagogico/x', { componente: 'lectura-critica' })).not.toEqual([]);
  });

  it('la carpeta por área sale de los componentes porArea que se le pasen, no de un nombre fijo', () => {
    expect(validarCarpetaPieza('funcional/x', { componente: 'funcional' }, ['funcional'])).not.toEqual([]);
    expect(validarCarpetaPieza('funcional/arq/x', { componente: 'funcional', area: 'arq' }, ['funcional'])).toEqual([]);
    expect(validarCarpetaPieza('disciplinar/x', { componente: 'disciplinar' }, [])).toEqual([]);
  });
});

describe('esquemas construidos desde un paquete', () => {
  const falso = {
    componentes: [{ id: 'funcional', nombre: 'Funcional' }],
    otrosComponentes: ['tramite'],
    contextos: [],
    areas: {},
  } as const;

  it('una pregunta solo admite los componentes de práctica del paquete', () => {
    const { esquemaPregunta: pregunta } = crearEsquemas(falso);
    expect(pregunta.safeParse({ ...preguntaBase, componente: 'pedagogico' }).success).toBe(false);
    expect(pregunta.safeParse({ ...preguntaBase, componente: 'funcional' }).success).toBe(true);
  });

  it('una lección admite también los otros componentes del paquete', () => {
    const { esquemaLeccion: leccion } = crearEsquemas(falso);
    expect(leccion.safeParse({ ...leccionMinima, componente: 'tramite' }).success).toBe(true);
    expect(leccion.safeParse({ ...leccionMinima, componente: 'entrevista' }).success).toBe(false);
  });

  it('si el paquete no declara contextos, solo se acepta la lista vacía', () => {
    const { esquemaPregunta: pregunta } = crearEsquemas(falso);
    const base = { ...preguntaBase, componente: 'funcional' };
    expect(pregunta.safeParse({ ...base, contextos: ['rural'] }).success).toBe(false);
    expect(pregunta.safeParse({ ...base, contextos: [] }).success).toBe(true);
  });

  it('con el paquete docente, las cinco ids de práctica siguen aceptadas', () => {
    const ids = PAQUETE.componentes.map((c) => c.id);
    expect([...COMPONENTES_PRACTICA]).toEqual(ids);
    for (const componente of ids) {
      const pregunta = { ...preguntaBase, componente, area: 'lengua-castellana' };
      expect(esquemaPregunta.safeParse(pregunta).success, componente).toBe(true);
    }
  });
});

describe('componentes por área', () => {
  const falso = {
    componentes: [
      { id: 'funcional', nombre: 'Funcional', porArea: true },
      { id: 'general', nombre: 'General' },
    ],
    otrosComponentes: [],
    contextos: [],
    areas: { arq: 'Arq' },
  } as const;
  const { esquemaPregunta: pregunta, esquemaCaso: caso, esquemaTarjeta: tarjeta } = crearEsquemas(falso);
  const base = { ...preguntaBase, componente: 'funcional' };

  it('una pregunta de un componente porArea sin área se rechaza y lo dice', () => {
    const resultado = pregunta.safeParse(base);
    expect(resultado.success).toBe(false);
    expect(resultado.error?.message).toContain('área');
  });

  it('con un área del paquete se acepta; con una ajena, no', () => {
    expect(pregunta.safeParse({ ...base, area: 'arq' }).success).toBe(true);
    expect(pregunta.safeParse({ ...base, area: 'otra' }).success).toBe(false);
  });

  it('un componente sin porArea no exige área', () => {
    expect(pregunta.safeParse({ ...preguntaBase, componente: 'general' }).success).toBe(true);
  });

  it('la regla vale también para casos y tarjetas', () => {
    const comunes = { fuentes: ['f'], estado: 'borrador', elaborado_con: 'ia', componente: 'funcional' };
    const textoCaso = 'Un caso de aula lo bastante largo para pasar el mínimo de ochenta caracteres del esquema.';
    expect(caso.safeParse({ ...comunes, titulo: 'Caso', texto: textoCaso }).success).toBe(false);
    expect(caso.safeParse({ ...comunes, titulo: 'Caso', texto: textoCaso, area: 'arq' }).success).toBe(true);
    expect(tarjeta.safeParse({ ...comunes, anverso: 'Pregunta', reverso: 'Respuesta' }).success).toBe(false);
    expect(tarjeta.safeParse({ ...comunes, anverso: 'Pregunta', reverso: 'Respuesta', area: 'arq' }).success).toBe(true);
  });
});
