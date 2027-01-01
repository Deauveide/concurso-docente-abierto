// El contrato de `concursos/<id>/entrenamiento.ts`. Sin `@concurso`: cada paquete lo cumple con sus componentes
// y su `contrato.check.ts` lo hace revisar por `astro check`.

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

/**
 * El diagnóstico. Con `porDificultad`, cada componente reparte sus preguntas por nivel y las ordena de
 * fácil a difícil; como un caso entra completo, un componente puede dar menos que `preguntasPorComponente`.
 */
export interface FormatoDiagnostico {
  preguntasPorComponente: number;
  porDificultad?: Record<1 | 2 | 3, number>;
}

/** Eje de la prueba: `id` en kebab-case, único dentro de su componente. */
export interface EjeReferencia {
  id: string;
  nombre: string;
}

/** Lo que el motor de entrenamiento necesita de un paquete, con `C` las ids de sus componentes de práctica. */
export interface EntrenamientoPaquete<C extends string> {
  /** El área del componente por área que se entrena, o null si el paquete no tiene áreas. */
  AREA_ACTIVA: string | null;
  FORMATO_PRUEBA: FormatoPrueba;
  FORMATO_SIMULACRO: {
    preguntasPorComponente: Record<C, number>;
    minutos: number;
    pesos: Partial<Record<C, number>> | null;
  };
  FORMATO_DIAGNOSTICO: FormatoDiagnostico;
  /** Tarjetas nuevas que se introducen por día en el repaso espaciado. */
  NUEVAS_POR_DIA: number;
  /** Mientras una fuente primaria no los confirme, `oficial` es false y la etiqueta lo dice. */
  EJES_REFERENCIA: {
    oficial: boolean;
    etiqueta: string;
    fuentes: string[];
    porComponente: Record<C, EjeReferencia[]>;
  };
  /** Un eje con menos de esta proporción de aciertos se marca "Repasa este eje". */
  UMBRAL_REPASO_EJE: number;
  MINUTOS_POR_PREGUNTA: number;
  /** Tamaños de la ronda de práctica, sin contar «Todas», y el que viene elegido. */
  PRACTICA: { tamanos: readonly number[]; tamanoInicial: number };
  /** Tamaños del cuestionario a medida y el que viene elegido. */
  CUESTIONARIO: { tamanos: readonly number[]; tamanoInicial: number };
  /**
   * Dominio: últimas `ventana` preguntas distintas. El de un componente se muestra desde `minimo` y el de un
   * eje desde `minimoPorEje`, o desde las que tenga el banco si son menos (nunca menos de 2).
   */
  DOMINIO: { ventana: number; minimo: number; minimoPorEje: number };
}
