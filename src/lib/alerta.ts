import type { EstadoCierre } from './fechas';

const CIERRE = 'cierre de inscripciones de la modalidad abierta';

export function textoCierre(estado: EstadoCierre): string {
  switch (estado.tipo) {
    case 'sin-fecha':
      return `La CNSC aún no publica el ${CIERRE}.`;
    case 'abierto':
      return estado.dias === 1
        ? `Falta 1 día para el ${CIERRE}.`
        : `Faltan ${estado.dias} días para el ${CIERRE}.`;
    case 'hoy':
      return 'Hoy cierran las inscripciones de la modalidad abierta.';
    case 'cerrado':
      return 'Las inscripciones de la modalidad abierta ya cerraron.';
  }
}

// Texto contrastado el 2026-11-20 con la definición de "Educación Continua" del Anexo Técnico.
export const TEXTO_REGLA_FORMACION =
  'Los cursos de formación continua solo suman si son de formación pedagógica, didáctica o gestión educativa, los dicta una institución autorizada, se hicieron en los últimos 5 años, el certificado indica más de 100 horas o 4 créditos académicos y terminaron a más tardar el último día de inscripciones. Un curso de 100 horas exactas no suma. Valen hasta 5 puntos de antecedentes, cerca de 1,5 puntos del puntaje final.';
