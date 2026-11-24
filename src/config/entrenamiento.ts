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
