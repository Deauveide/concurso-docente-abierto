import type { ComponentePractica } from '@motor/lib/esquemas';
import { PAQUETE } from './paquete';

export interface FormatoPrueba {
  oficial: boolean;
  etiqueta: string;
  opcionesPorPregunta: 3 | 4;
  /** Cuántas preguntas trae cada caso: regla editorial de la plataforma, no un dato oficial. */
  preguntasPorCaso: { min: number; max: number } | null;
  soloConCaso: boolean;
  notaCalificacion: string;
  fuentes: string[];
}

/** Una sola fuente: el área activa la declara el paquete. */
export const AREA_ACTIVA = PAQUETE.areaActiva;

export const FORMATO_PRUEBA: FormatoPrueba = {
  oficial: false,
  etiqueta:
    'Formato provisional: la CNSC aún no publica la Guía de Orientación de 2026. Las tres opciones por pregunta y los dos minutos por pregunta son lo que reporta una fuente secundaria no oficial (los simulacros de ConMérito, que dicen reconstruir la prueba de 2022) y la plataforma los adopta de forma provisional. Las preguntas por caso (de 2 a 5) son una regla editorial de la plataforma. Nada de esto es un dato oficial.',
  opcionesPorPregunta: 3,
  // Regla editorial de la plataforma para escribir los casos, no un dato oficial de la CNSC.
  preguntasPorCaso: { min: 2, max: 5 },
  soloConCaso: false,
  notaCalificacion:
    'La CNSC no ha publicado cómo calificará la prueba escrita de 2026. Aquí el puntaje es el porcentaje de respuestas correctas. Para docentes, el mínimo aprobatorio es 60 sobre 100 (Acuerdo 270 de 2026, art. 13).',
  fuentes: ['anexo-tecnico-2026', 'acuerdo-270-2026-bogota', 'conmerito-simulacros-2026'],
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
    'Ejes provisionales: los de competencias blandas vienen del Anexo Técnico de 2026 (numeral 2.1); los demás están reconstruidos por fuentes secundarias a partir de la prueba de 2022.',
  fuentes: ['conmerito-simulacros-2026', 'anexo-tecnico-2026'],
  porComponente: {
    'lectura-critica': [{ id: 'lectura-critica', nombre: 'Lectura crítica' }],
    'razonamiento-cuantitativo': [
      { id: 'pensamiento-numerico', nombre: 'Pensamiento numérico' },
      { id: 'razonamiento-matematico', nombre: 'Razonamiento matemático' },
    ],
    'competencias-blandas': [
      { id: 'liderazgo', nombre: 'Liderazgo' },
      { id: 'etica', nombre: 'Ética' },
      { id: 'trabajo-en-equipo', nombre: 'Trabajo en equipo' },
      { id: 'ciudadania', nombre: 'Ciudadanía' },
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

/** Minutos por pregunta del cuestionario cronometrado: cifra que reporta una fuente secundaria no oficial (ConMérito, simulacro 1, p. 1), adoptada de forma provisional; no es un dato oficial. */
export const MINUTOS_POR_PREGUNTA = 2;

/** Tamaños del cuestionario a medida (Decisión 16). */
export const CUESTIONARIO = { tamanos: [10, 20, 40] as const, tamanoInicial: 20 };

/** Dominio por componente: últimas `ventana` preguntas distintas; se muestra desde `minimo`. */
export const DOMINIO = { ventana: 20, minimo: 5 } as const;
