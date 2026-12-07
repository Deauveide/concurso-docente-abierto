import type { EntrenamientoPaquete, FormatoPrueba } from '@motor/motor/entrenamiento';
import { PAQUETE } from './paquete';

/**
 * Sin entrenamiento: el motor no genera `/entrenar/` ni `/aprende/` y nada lee estos valores. Se exportan para cumplir
 * el contrato con registros vacíos. No se usa `ComponentePractica` del motor: en `tsconfig` es la del docente.
 */
type Componente = (typeof PAQUETE.componentes)[number]['id'];
type Entrenamiento = EntrenamientoPaquete<Componente>;

export const AREA_ACTIVA = PAQUETE.areaActiva;

export const FORMATO_PRUEBA: FormatoPrueba = {
  oficial: false,
  etiqueta: 'El sitio todavía no tiene práctica: no hay formato de preguntas.',
  opcionesPorPregunta: 4,
  preguntasPorCaso: null,
  soloConCaso: false,
  notaCalificacion: 'Sin práctica todavía.',
  fuentes: [],
};

export const FORMATO_SIMULACRO: Entrenamiento['FORMATO_SIMULACRO'] = {
  preguntasPorComponente: {},
  minutos: 0,
  pesos: null,
};

export const FORMATO_DIAGNOSTICO: Entrenamiento['FORMATO_DIAGNOSTICO'] = { preguntasPorComponente: 0 };

export const NUEVAS_POR_DIA = 0;

export const EJES_REFERENCIA: Entrenamiento['EJES_REFERENCIA'] = {
  oficial: false,
  etiqueta: 'El sitio todavía no tiene práctica: no hay ejes.',
  fuentes: [],
  porComponente: {},
};

export const UMBRAL_REPASO_EJE = 2 / 3;

export const MINUTOS_POR_PREGUNTA = 0;

export const CUESTIONARIO = { tamanos: [] as const, tamanoInicial: 0 };

export const DOMINIO = { ventana: 0, minimo: 0 } as const;
