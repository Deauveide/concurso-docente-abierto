import type { ComponentePractica } from '../lib/esquemas';

export interface FormatoPrueba {
  oficial: boolean;
  etiqueta: string;
  opcionesPorPregunta: 3 | 4;
  preguntasPorCaso: { min: number; max: number } | null;
  soloConCaso: boolean;
  notaCalificacion: string;
  fuentes: string[];
}

export const AREA_ACTIVA = 'lengua-castellana';

export const FORMATO_PRUEBA: FormatoPrueba = {
  oficial: false,
  etiqueta:
    'Formato provisional: la CNSC aún no publica la Guía de Orientación de 2026; se toma como referencia el concurso anterior de población mayoritaria (2022).',
  opcionesPorPregunta: 3,
  preguntasPorCaso: { min: 2, max: 5 },
  soloConCaso: false,
  notaCalificacion:
    'La CNSC califica en escala estandarizada de 0 a 100 puntos y exige un mínimo aprobatorio de 60 puntos; en esta plataforma el puntaje del simulacro corresponde al porcentaje directo de aciertos.',
  fuentes: ['anexo-tecnico-2026', 'acuerdo-270-2026-bogota'],
};

export const FORMATO_SIMULACRO: {
  preguntasPorComponente: Record<ComponentePractica, number>;
  minutos: number;
  pesos: Partial<Record<ComponentePractica, number>> | null;
} = {
  preguntasPorComponente: {
    'lectura-critica': 8,
    'razonamiento-cuantitativo': 8,
    'competencias-blandas': 8,
    pedagogico: 8,
    disciplinar: 8,
  },
  minutos: 80,
  pesos: null,
};

export const FORMATO_DIAGNOSTICO: {
  preguntasPorComponente: number;
} = {
  preguntasPorComponente: 4,
};

/** Tarjetas nuevas que se introducen por día en el repaso espaciado. */
export const NUEVAS_POR_DIA = 10;

/** Eje de la prueba: `id` en kebab-case, único dentro de su componente. */
export interface EjeReferencia {
  id: string;
  nombre: string;
}

/**
 * Ejes de la prueba escrita repartidos entre los componentes de la práctica (Decisión 17).
 * Mientras una fuente primaria no los confirme, `oficial` es false y la etiqueta empieza por "Ejes provisionales".
 */
export const EJES_REFERENCIA: {
  oficial: boolean;
  etiqueta: string;
  fuentes: string[];
  porComponente: Record<ComponentePractica, EjeReferencia[]>;
} = {
  oficial: false,
  etiqueta:
    'Ejes provisionales: reconstruidos por fuentes secundarias a partir de la prueba de 2022. En competencias blandas, los ejes son los valores y las conductas que, según esas fuentes, evaluaron las preguntas de tipo psicotécnico de esa prueba.',
  fuentes: ['conmerito-simulacros-2026'],
  porComponente: {
    'lectura-critica': [{ id: 'lectura-critica', nombre: 'Lectura crítica' }],
    'razonamiento-cuantitativo': [
      { id: 'pensamiento-numerico', nombre: 'Pensamiento numérico' },
      { id: 'razonamiento-matematico', nombre: 'Razonamiento matemático' },
    ],
    'competencias-blandas': [
      { id: 'compromiso', nombre: 'Compromiso' },
      { id: 'compromiso-con-la-organizacion', nombre: 'Compromiso con la organización' },
      { id: 'diligencia', nombre: 'Diligencia' },
      { id: 'honestidad', nombre: 'Honestidad' },
      { id: 'iniciativa', nombre: 'Iniciativa' },
      { id: 'justicia', nombre: 'Justicia' },
      { id: 'respeto', nombre: 'Respeto' },
    ],
    pedagogico: [
      { id: 'evaluacion-del-aprendizaje', nombre: 'Evaluación del aprendizaje' },
      { id: 'pedagogia-y-didactica', nombre: 'Pedagogía y didáctica' },
      { id: 'ofimatica', nombre: 'Ofimática' },
      { id: 'comunicacion-institucional', nombre: 'Comunicación institucional' },
      {
        id: 'interaccion-con-la-comunidad-y-el-entorno',
        nombre: 'Interacción con la comunidad y el entorno',
      },
      {
        id: 'participacion-y-seguimiento-de-procesos-institucionales',
        nombre: 'Participación y seguimiento de procesos institucionales',
      },
      { id: 'planeacion-y-organizacion', nombre: 'Planeación y organización' },
      { id: 'uso-eficiente-de-recursos-pedagogicos', nombre: 'Uso eficiente de recursos pedagógicos' },
    ],
    disciplinar: [
      {
        id: 'conocimientos-especificos-lengua-castellana',
        nombre: 'Conocimientos específicos de Lengua Castellana',
      },
    ],
  },
};

/** Un eje con menos de esta proporción de aciertos se marca "Repasa este eje". */
export const UMBRAL_REPASO_EJE = 2 / 3;

/** Referencia de 2022: 5 horas para unas 142 preguntas (fuente secundaria). */
export const MINUTOS_POR_PREGUNTA = 2;

/** Tamaños del cuestionario a medida (Decisión 16). */
export const CUESTIONARIO = { tamanos: [10, 20, 40] as const, tamanoInicial: 20 };

/** Dominio por componente: últimas `ventana` preguntas distintas; se muestra desde `minimo`. */
export const DOMINIO = { ventana: 20, minimo: 5 } as const;
