import type { EntrenamientoPaquete, FormatoPrueba } from '@motor/motor/entrenamiento';
import { PAQUETE } from './paquete';

/** Los componentes de este paquete. No se usa `ComponentePractica` del motor: en `tsconfig` es la del docente. */
type Componente = (typeof PAQUETE.componentes)[number]['id'];
type Entrenamiento = EntrenamientoPaquete<Componente>;

export const AREA_ACTIVA = PAQUETE.areaActiva;

export const FORMATO_PRUEBA: FormatoPrueba = {
  oficial: false,
  etiqueta:
    'Formato provisional: la CNSC aún no publica la guía de orientación de las CAR. Las tres opciones con una sola correcta vienen de la guía del concurso anterior de las CAR (2020). Las tres preguntas por caso y los dos minutos por pregunta son reglas de este sitio. La prueba comportamental podría usar otro formato, como una escala de acuerdo sin respuestas correctas.',
  opcionesPorPregunta: 3,
  // Regla editorial de la plataforma, no un dato oficial de la CNSC.
  preguntasPorCaso: { min: 3, max: 5 },
  soloConCaso: true,
  notaCalificacion:
    'Aquí el puntaje es el porcentaje de respuestas correctas. No equivale al puntaje del concurso: las pruebas escritas comparan el desempeño de cada persona con el del grupo de admitidos a su mismo empleo (Anexo, numeral 5), así que este resultado no dice si alcanzarías el mínimo de 65,00 de la funcional.',
  fuentes: ['guia-pruebas-car-2020', 'guia-pruebas-eon-corpomojana-2026', 'anexo-tecnico-car-2026'],
};

/** Tres casos completos por componente. */
export const FORMATO_SIMULACRO: Entrenamiento['FORMATO_SIMULACRO'] = {
  preguntasPorComponente: { comportamentales: 9, 'base-comun': 9, 'territorio-ambiente': 9 },
  minutos: 54,
  pesos: null,
};

export const FORMATO_DIAGNOSTICO: Entrenamiento['FORMATO_DIAGNOSTICO'] = {
  preguntasPorComponente: 6,
  porDificultad: { 1: 2, 2: 2, 3: 2 },
};

/** Tarjetas nuevas que se introducen por día en el repaso espaciado. */
export const NUEVAS_POR_DIA = 10;

export const EJES_REFERENCIA: Entrenamiento['EJES_REFERENCIA'] = {
  oficial: false,
  etiqueta:
    'Ejes provisionales: los comportamentales son las competencias comunes y del nivel profesional del Decreto 815 de 2018, que cita el Anexo. Los de la funcional los dedujo este sitio de las funciones de los empleos profesionales de la oferta: no son el temario oficial, que la CNSC no ha publicado.',
  fuentes: ['decreto-815-2018', 'anexo-tecnico-car-2026', 'simo-opec-car-2026'],
  porComponente: {
    comportamentales: [
      { id: 'aprendizaje-continuo', nombre: 'Aprendizaje continuo' },
      { id: 'orientacion-a-resultados', nombre: 'Orientación a resultados' },
      { id: 'orientacion-al-usuario', nombre: 'Orientación al usuario y al ciudadano' },
      { id: 'compromiso-con-la-organizacion', nombre: 'Compromiso con la organización' },
      { id: 'trabajo-en-equipo', nombre: 'Trabajo en equipo' },
      { id: 'adaptacion-al-cambio', nombre: 'Adaptación al cambio' },
      { id: 'aporte-tecnico-profesional', nombre: 'Aporte técnico-profesional' },
      { id: 'comunicacion-efectiva', nombre: 'Comunicación efectiva' },
      { id: 'gestion-de-procedimientos', nombre: 'Gestión de procedimientos' },
      { id: 'instrumentacion-de-decisiones', nombre: 'Instrumentación de decisiones' },
    ],
    'base-comun': [
      { id: 'marco-institucional', nombre: 'Marco institucional' },
      { id: 'permisos-y-seguimiento', nombre: 'Permisos y seguimiento' },
      { id: 'sancionatorio-ambiental', nombre: 'Sancionatorio ambiental' },
      { id: 'contratacion-y-supervision', nombre: 'Contratación y supervisión' },
      { id: 'peticiones-y-acto-administrativo', nombre: 'Peticiones y acto administrativo' },
      { id: 'planeacion-y-proyectos', nombre: 'Planeación y proyectos' },
      { id: 'educacion-ambiental', nombre: 'Educación ambiental y participación' },
      { id: 'calidad-y-mipg', nombre: 'Calidad y MIPG' },
    ],
    'territorio-ambiente': [
      { id: 'determinantes-y-pot', nombre: 'Determinantes ambientales y POT' },
      { id: 'suelo-rural-y-suburbano', nombre: 'Suelo rural y suburbano' },
      { id: 'cuencas', nombre: 'Ordenación de cuencas' },
      { id: 'gestion-del-riesgo', nombre: 'Gestión del riesgo' },
      { id: 'conceptos-tecnicos', nombre: 'Conceptos técnicos' },
      { id: 'obras', nombre: 'Obras e infraestructura' },
    ],
  },
};

/** Un eje con menos de esta proporción de aciertos se marca "Repasa este eje". */
export const UMBRAL_REPASO_EJE = 2 / 3;

/** Regla de este sitio, no un dato oficial. */
export const MINUTOS_POR_PREGUNTA = 2;

/** Tamaños de la ronda de práctica, sin contar «Todas»: múltiplos de 3, porque cada caso trae tres preguntas. */
export const PRACTICA = { tamanos: [6, 9, 18] as const, tamanoInicial: 9 };

export const CUESTIONARIO = { tamanos: [9, 18, 36] as const, tamanoInicial: 18 };

/** Dominio por componente: últimas `ventana` preguntas distintas; se muestra desde `minimo`. */
export const DOMINIO = { ventana: 18, minimo: 5, minimoPorEje: 3 } as const;
