import { describe, expect, it } from 'vitest';
import {
  construirBanco,
  construirTarjetas,
  ordenOpciones,
  parrafos,
  type EntradasBanco,
} from '../../src/lib/banco';
import type { Caso, Pregunta, Tarjeta } from '../../src/lib/esquemas';

const entradas: EntradasBanco = {
  preguntas: [
    {
      id: 'lectura-critica/rio-2',
      data: {
        titulo: 'Río 2',
        componente: 'lectura-critica',
        area: 'comun',
        caso: 'lectura-critica/caso-rio',
        enunciado: 'Enunciado de la segunda pregunta.',
        opciones: [
          { id: 'a', texto: 'Opción 1', justificacion: 'Justificación extensa de la opción 1.' },
          { id: 'b', texto: 'Opción 2', justificacion: 'Justificación extensa de la opción 2.' },
          { id: 'c', texto: 'Opción 3', justificacion: 'Justificación extensa de la opción 3.' },
        ],
        clave: 'a',
        dificultad: 1,
        ejes: [],
        contextos: [],
        fuentes: ['f1'],
        estado: 'borrador',
        elaborado_con: 'ia',
        licencia: 'CC-BY-SA-4.0',
      } as Pregunta,
    },
    {
      id: 'lectura-critica/rio-1',
      data: {
        titulo: 'Río 1',
        componente: 'lectura-critica',
        area: 'comun',
        caso: 'lectura-critica/caso-rio',
        enunciado: 'Enunciado de la primera pregunta.',
        opciones: [
          { id: 'a', texto: 'Opción 1', justificacion: 'Justificación extensa de la opción 1.' },
          { id: 'b', texto: 'Opción 2', justificacion: 'Justificación extensa de la opción 2.' },
          { id: 'c', texto: 'Opción 3', justificacion: 'Justificación extensa de la opción 3.' },
        ],
        clave: 'a',
        dificultad: 2,
        ejes: [],
        contextos: [],
        fuentes: ['f1'],
        estado: 'verificado-contra-fuente',
        elaborado_con: 'ia',
        verificado_en: new Date('2026-11-20'),
        licencia: 'CC-BY-SA-4.0',
      } as Pregunta,
    },
    {
      id: 'razonamiento-cuantitativo/x',
      data: {
        titulo: 'Pregunta X',
        componente: 'razonamiento-cuantitativo',
        area: 'comun',
        enunciado: 'Enunciado de razonamiento cuantitativo.',
        opciones: [
          { id: 'a', texto: 'Opción 1', justificacion: 'Justificación extensa de la opción 1.' },
          { id: 'b', texto: 'Opción 2', justificacion: 'Justificación extensa de la opción 2.' },
          { id: 'c', texto: 'Opción 3', justificacion: 'Justificación extensa de la opción 3.' },
        ],
        clave: 'b',
        dificultad: 1,
        ejes: [],
        contextos: [],
        fuentes: ['f1'],
        estado: 'borrador',
        elaborado_con: 'ia',
        licencia: 'CC-BY-SA-4.0',
      } as Pregunta,
    },
    {
      id: 'disciplinar/lengua-castellana/d1',
      data: {
        titulo: 'Disciplina 1',
        componente: 'disciplinar',
        area: 'lengua-castellana',
        enunciado: 'Enunciado de disciplina lengua castellana.',
        opciones: [
          { id: 'a', texto: 'Opción 1', justificacion: 'Justificación extensa de la opción 1.' },
          { id: 'b', texto: 'Opción 2', justificacion: 'Justificación extensa de la opción 2.' },
          { id: 'c', texto: 'Opción 3', justificacion: 'Justificación extensa de la opción 3.' },
        ],
        clave: 'c',
        dificultad: 3,
        ejes: [],
        contextos: [],
        fuentes: ['f1'],
        estado: 'borrador',
        elaborado_con: 'ia',
        licencia: 'CC-BY-SA-4.0',
      } as Pregunta,
    },
    {
      id: 'disciplinar/matematicas/d2',
      data: {
        titulo: 'Disciplina 2',
        componente: 'disciplinar',
        area: 'matematicas',
        enunciado: 'Enunciado de disciplina matemáticas.',
        opciones: [
          { id: 'a', texto: 'Opción 1', justificacion: 'Justificación extensa de la opción 1.' },
          { id: 'b', texto: 'Opción 2', justificacion: 'Justificación extensa de la opción 2.' },
          { id: 'c', texto: 'Opción 3', justificacion: 'Justificación extensa de la opción 3.' },
        ],
        clave: 'a',
        dificultad: 2,
        ejes: [],
        contextos: [],
        fuentes: ['f1'],
        estado: 'borrador',
        elaborado_con: 'ia',
        licencia: 'CC-BY-SA-4.0',
      } as Pregunta,
    },
  ],
  casos: [
    {
      id: 'lectura-critica/caso-rio',
      data: {
        titulo: 'Caso Río',
        componente: 'lectura-critica',
        area: 'comun',
        texto:
          'Texto amplio del caso río con suficiente longitud para superar el mínimo de ochenta caracteres requeridos por el esquema.',
        ejes: [],
        contextos: [],
        fuentes: ['f1'],
        estado: 'borrador',
        elaborado_con: 'ia',
        licencia: 'CC-BY-SA-4.0',
      } as Caso,
    },
    {
      id: 'lectura-critica/caso-sin-citar',
      data: {
        titulo: 'Caso Sin Citar',
        componente: 'lectura-critica',
        area: 'comun',
        texto:
          'Texto amplio de un caso que no está citado por ninguna pregunta del componente.',
        ejes: [],
        contextos: [],
        fuentes: ['f1'],
        estado: 'borrador',
        elaborado_con: 'ia',
        licencia: 'CC-BY-SA-4.0',
      } as Caso,
    },
  ],
  fuentes: [
    {
      id: 'f1',
      data: {
        titulo: 'Fuente Oficial',
        tipo: 'anexo',
        emisor: 'CNSC',
        anio: 2026,
        url: 'https://cnsc.gov.co/doc.pdf',
        consultado_en: new Date('2026-11-20'),
      },
    },
  ],
};

describe('construcción del banco de preguntas', () => {
  it('construye el banco filtrando por componente y ordenando por id', () => {
    const banco = construirBanco('lectura-critica', 'lengua-castellana', entradas);
    expect(banco.preguntas.map((p) => p.id)).toEqual([
      'lectura-critica/rio-1',
      'lectura-critica/rio-2',
    ]);
    expect(Object.keys(banco.casos)).toEqual(['lectura-critica/caso-rio']);
    expect(banco.preguntas[0].procedencia).toEqual({
      estado: 'verificado-contra-fuente',
      elaborado_con: 'ia',
      verificado_en: '2026-11-20',
    });
    expect(banco.preguntas[0].fuentes[0]).toEqual({
      titulo: entradas.fuentes[0].data.titulo,
      url: entradas.fuentes[0].data.url,
    });
  });

  it('publica los ejes de cada pregunta', () => {
    const conEjes: EntradasBanco = {
      ...entradas,
      preguntas: entradas.preguntas.map((p) =>
        p.id === 'lectura-critica/rio-1' ? { ...p, data: { ...p.data, ejes: ['lectura-critica'] } } : p
      ),
    };
    const banco = construirBanco('lectura-critica', 'lengua-castellana', conEjes);
    expect(banco.preguntas.map((p) => p.ejes)).toEqual([['lectura-critica'], []]);
  });

  it('filtra por área en el componente disciplinar', () => {
    expect(
      construirBanco('disciplinar', 'lengua-castellana', entradas).preguntas.map((p) => p.id)
    ).toEqual(['disciplinar/lengua-castellana/d1']);
  });

  it('sin área activa, el componente por área no toma piezas de ninguna área', () => {
    expect(construirBanco('disciplinar', null, entradas).preguntas.map((p) => p.id)).not.toContain(
      'disciplinar/lengua-castellana/d1'
    );
    expect(construirBanco('disciplinar', null, entradas).area).toBeNull();
  });

  it('lanza error cuando una pieza cita una fuente inexistente', () => {
    expect(() =>
      construirBanco('lectura-critica', 'lengua-castellana', { ...entradas, fuentes: [] })
    ).toThrow('cita la fuente inexistente');
  });

  it('divide textos en párrafos limpiando espacios', () => {
    expect(parrafos('Uno.\n\n  Dos.\nsigue.\n\n\n')).toEqual(['Uno.', 'Dos.\nsigue.']);
  });

  it('baraja opciones de manera determinista según la semilla y el id', () => {
    const banco = construirBanco('lectura-critica', 'lengua-castellana', entradas);
    expect(ordenOpciones(banco.preguntas[0], 5)).toEqual(ordenOpciones(banco.preguntas[0], 5));
  });

  it('construye tarjetas públicas resolviendo fuentes y fechas', () => {
    const tarjetas: { id: string; data: Tarjeta }[] = [
      {
        id: 'pedagogico/t1',
        data: {
          componente: 'pedagogico',
          area: 'comun',
          anverso: 'Pregunta',
          reverso: 'Respuesta',
          ejes: [],
          contextos: [],
          fuentes: ['f1'],
          estado: 'borrador',
          elaborado_con: 'ia',
          licencia: 'CC-BY-SA-4.0',
        },
      },
    ];
    const resultado = construirTarjetas(tarjetas, entradas.fuentes, 'lengua-castellana');
    expect(resultado).toHaveLength(1);
    expect(resultado[0].id).toBe('pedagogico/t1');
    expect(resultado[0].fuentes[0].titulo).toBe('Fuente Oficial');
  });
});
