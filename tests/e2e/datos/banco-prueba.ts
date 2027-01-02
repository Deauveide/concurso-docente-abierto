import type { BancoComponente, TarjetaPublica } from '../../../src/lib/banco';
import type { ComponentePractica } from '../../../src/lib/esquemas';
import { EJES_REFERENCIA } from '@concurso/entrenamiento';

export const BANCO_PRUEBA: BancoComponente = {
  componente: 'lectura-critica',
  area: 'comun',
  casos: {
    'lectura-critica/caso-rio': {
      id: 'lectura-critica/caso-rio',
      titulo: 'El río de la comunidad',
      texto:
        'En una comunidad ribereña del Pacífico, los docentes integran los saberes ancestrales sobre la corriente y la pesca en el currículo escolar.\n\nLos estudiantes recopilan relatos de los mayores y analizan cómo las crecientes del río han moldeado las dinámicas comunitarias.',
      atribucion: 'Relato adaptado para fines pedagógicos',
      contextos: ['rural'],
      fuentes: [{ titulo: 'Anexo Técnico 2026', url: 'https://cnsc.gov.co' }],
      procedencia: {
        estado: 'verificado-contra-fuente',
        elaborado_con: 'ia',
        verificado_en: '2026-11-20',
      },
    },
  },
  preguntas: [
    {
      id: 'lectura-critica/rio-1',
      titulo: 'Comprensión global del relato',
      componente: 'lectura-critica',
      caso: 'lectura-critica/caso-rio',
      enunciado: '¿Cuál es el propósito central de integrar los relatos de los mayores en el currículo?',
      opciones: [
        {
          id: 'a',
          texto: 'Vincular el saber comunitario con el aprendizaje formal.',
          justificacion:
            'Es correcta porque articula los conocimientos tradicionales con las actividades escolares.',
        },
        {
          id: 'b',
          texto: 'Reemplazar las asignaturas obligatorias de ciencias.',
          justificacion:
            'Es incorrecta porque no se eliminan las áreas fundamentales de la Ley 115.',
        },
        {
          id: 'c',
          texto: 'Evitar el uso de textos escritos en la escuela.',
          justificacion:
            'Es incorrecta porque la tradición oral complementa y no prohíbe la escritura.',
        },
      ],
      clave: 'a',
      dificultad: 1,
      ejes: ['lectura-critica'],
      contextos: ['rural'],
      leccion: null,
      fuentes: [{ titulo: 'Anexo Técnico 2026', url: 'https://cnsc.gov.co' }],
      procedencia: {
        estado: 'verificado-contra-fuente',
        elaborado_con: 'ia',
        verificado_en: '2026-11-20',
      },
    },
    {
      id: 'lectura-critica/rio-2',
      titulo: 'Inferencia de relaciones en el texto',
      componente: 'lectura-critica',
      caso: 'lectura-critica/caso-rio',
      enunciado: 'Del segundo párrafo se deduce que las dinámicas comunitarias están condicionadas por:',
      opciones: [
        {
          id: 'a',
          texto: 'El aislamiento geográfico permanente.',
          justificacion:
            'Es incorrecta porque el texto se enfoca en la adaptación activa, no en el aislamiento pasivo.',
        },
        {
          id: 'b',
          texto: 'Los ciclos y variaciones ambientales del río.',
          justificacion:
            'Es correcta porque el texto señala directamente que las crecientes han moldeado las dinámicas comunitarias.',
        },
        {
          id: 'c',
          texto: 'La ausencia total de tecnología moderna.',
          justificacion:
            'Es incorrecta porque el texto no se refiere a la tecnología sino al entorno ambiental.',
        },
      ],
      clave: 'b',
      dificultad: 2,
      ejes: ['lectura-critica'],
      contextos: ['rural'],
      leccion: null,
      fuentes: [{ titulo: 'Anexo Técnico 2026', url: 'https://cnsc.gov.co' }],
      procedencia: {
        estado: 'borrador',
        elaborado_con: 'ia',
        verificado_en: null,
      },
    },
    {
      id: 'lectura-critica/suelta-1',
      titulo: 'Lectura crítica de texto urbano',
      componente: 'lectura-critica',
      caso: null,
      enunciado: 'Un editorial argumenta sobre el impacto de la movilidad escolar en el bienestar estudiantil.',
      opciones: [
        {
          id: 'a',
          texto: 'Aumentar las horas de clase presencial.',
          justificacion:
            'Es incorrecta porque no atiende los tiempos de desplazamiento.',
        },
        {
          id: 'b',
          texto: 'Priorizar el transporte escolar seguro y accesible.',
          justificacion:
            'Es correcta porque responde directamente a la tesis del editorial sobre bienestar y movilidad.',
        },
        {
          id: 'c',
          texto: 'Eliminar las sedes escolares periféricas.',
          justificacion:
            'Es incorrecta porque afectaría negativamente la cobertura educativa.',
        },
      ],
      clave: 'b',
      dificultad: 3,
      ejes: ['lectura-critica'],
      contextos: ['urbano'],
      leccion: null,
      fuentes: [{ titulo: 'Anexo Técnico 2026', url: 'https://cnsc.gov.co' }],
      procedencia: {
        estado: 'verificado-contra-fuente',
        elaborado_con: 'ia',
        verificado_en: '2026-11-20',
      },
    },
  ],
};

export const TARJETAS_PRUEBA: TarjetaPublica[] = [
  {
    id: 'lectura-critica/t1',
    componente: 'lectura-critica',
    anverso: '¿Qué evalúa la dimensión crítica en lectura?',
    reverso: 'La capacidad de tomar postura argumentada frente al texto y valorar su validez.',
    leccion: null,
    fuentes: [{ titulo: 'Guía ICFES', url: 'https://icfes.gov.co' }],
    procedencia: {
      estado: 'verificado-contra-fuente',
      elaborado_con: 'ia',
      verificado_en: '2026-11-20',
    },
  },
  {
    id: 'pedagogico/t1',
    componente: 'pedagogico',
    anverso: '¿Cuál es el objeto del Decreto 1290 de 2009?',
    reverso: 'Reglamentar la evaluación del aprendizaje y la promoción de los estudiantes de educación básica y media.',
    leccion: null,
    fuentes: [{ titulo: 'Decreto 1290', url: 'https://mineducacion.gov.co' }],
    procedencia: {
      estado: 'verificado-contra-fuente',
      elaborado_con: 'ia',
      verificado_en: '2026-11-20',
    },
  },
  {
    id: 'pedagogico/t2',
    componente: 'pedagogico',
    anverso: '¿Qué es el PIAR según el Decreto 1421 de 2017?',
    reverso: 'El Plan Individual de Ajustes Razonables para garantizar la inclusión y el aprendizaje de estudiantes con discapacidad.',
    leccion: null,
    fuentes: [{ titulo: 'Decreto 1421', url: 'https://mineducacion.gov.co' }],
    procedencia: {
      estado: 'verificado-contra-fuente',
      elaborado_con: 'ia',
      verificado_en: '2026-11-20',
    },
  },
];

/**
 * El banco de prueba copiado a otro componente. Las dos preguntas del caso llevan el primer eje de
 * referencia del componente y la suelta el segundo (o el primero, si el componente tiene uno solo).
 */
export function bancoPara(componente: ComponentePractica): BancoComponente {
  const prefijo = componente;
  const ejes = EJES_REFERENCIA.porComponente[componente];
  const preguntas = BANCO_PRUEBA.preguntas.map((p) => ({
    ...p,
    id: `${prefijo}/${p.id.split('/')[1]}`,
    componente,
    caso: p.caso ? `${prefijo}/${p.caso.split('/')[1]}` : null,
    ejes: [p.caso ? ejes[0].id : (ejes[1] ?? ejes[0]).id],
  }));

  const casos: Record<string, BancoComponente['casos'][string]> = {};
  for (const [k, c] of Object.entries(BANCO_PRUEBA.casos)) {
    const nuevoId = `${prefijo}/${k.split('/')[1]}`;
    casos[nuevoId] = {
      ...c,
      id: nuevoId,
    };
  }

  return {
    componente,
    area: 'comun',
    preguntas,
    casos,
  };
}
