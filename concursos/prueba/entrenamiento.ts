import { PAQUETE } from './paquete';

/** Los componentes de este paquete. No se usa `ComponentePractica` del motor: en `tsconfig` es la del docente. */
type Componente = (typeof PAQUETE.componentes)[number]['id'];

export interface FormatoPrueba {
  oficial: boolean;
  etiqueta: string;
  opcionesPorPregunta: 3 | 4;
  preguntasPorCaso: { min: number; max: number } | null;
  soloConCaso: boolean;
  notaCalificacion: string;
  fuentes: string[];
}

/** Sin áreas: el paquete no tiene componente por área. */
export const AREA_ACTIVA = PAQUETE.areaActiva;

export const FORMATO_PRUEBA: FormatoPrueba = {
  oficial: false,
  etiqueta: 'Formato inventado para el paquete de prueba del motor.',
  opcionesPorPregunta: 3,
  preguntasPorCaso: null,
  soloConCaso: false,
  notaCalificacion: 'El puntaje es el porcentaje de respuestas correctas.',
  fuentes: ['manual-de-prueba'],
};

export const FORMATO_SIMULACRO: {
  preguntasPorComponente: Record<Componente, number>;
  minutos: number;
  pesos: Partial<Record<Componente, number>> | null;
} = {
  preguntasPorComponente: { basico: 2, aplicado: 2 },
  minutos: 8,
  pesos: null,
};

export const FORMATO_DIAGNOSTICO: {
  preguntasPorComponente: number;
} = {
  preguntasPorComponente: 1,
};

/** Tarjetas nuevas que se introducen por día en el repaso espaciado. */
export const NUEVAS_POR_DIA = 2;

export interface EjeReferencia {
  id: string;
  nombre: string;
}

export const EJES_REFERENCIA: {
  oficial: boolean;
  etiqueta: string;
  fuentes: string[];
  porComponente: Record<Componente, EjeReferencia[]>;
} = {
  oficial: false,
  etiqueta: 'Ejes inventados para el paquete de prueba del motor.',
  fuentes: ['manual-de-prueba'],
  porComponente: {
    basico: [{ id: 'conceptos', nombre: 'Conceptos' }],
    aplicado: [{ id: 'aplicacion', nombre: 'Aplicación' }],
  },
};

export const UMBRAL_REPASO_EJE = 2 / 3;

export const MINUTOS_POR_PREGUNTA = 2;

export const CUESTIONARIO = { tamanos: [2, 4] as const, tamanoInicial: 2 };

export const DOMINIO = { ventana: 4, minimo: 2 } as const;
