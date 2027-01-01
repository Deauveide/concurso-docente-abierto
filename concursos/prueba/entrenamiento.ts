import type { EntrenamientoPaquete, FormatoPrueba } from '@motor/motor/entrenamiento';
import { PAQUETE } from './paquete';

/** Los componentes de este paquete. No se usa `ComponentePractica` del motor: en `tsconfig` es la del docente. */
type Componente = (typeof PAQUETE.componentes)[number]['id'];
type Entrenamiento = EntrenamientoPaquete<Componente>;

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

export const FORMATO_SIMULACRO: Entrenamiento['FORMATO_SIMULACRO'] = {
  preguntasPorComponente: { basico: 2, aplicado: 2 },
  minutos: 8,
  pesos: null,
};

export const FORMATO_DIAGNOSTICO: Entrenamiento['FORMATO_DIAGNOSTICO'] = {
  preguntasPorComponente: 1,
};

/** Tarjetas nuevas que se introducen por día en el repaso espaciado. */
export const NUEVAS_POR_DIA = 2;

export const EJES_REFERENCIA: Entrenamiento['EJES_REFERENCIA'] = {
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

export const PRACTICA = { tamanos: [2, 4] as const, tamanoInicial: 2 };

export const CUESTIONARIO = { tamanos: [2, 4] as const, tamanoInicial: 2 };

export const DOMINIO = { ventana: 4, minimo: 2, minimoPorEje: 2 } as const;
