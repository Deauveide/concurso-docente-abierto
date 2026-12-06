import type { EstadoCierre } from '@motor/lib/fechas';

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

// Las cinco condiciones de la formación continua, contrastadas el 2026-11-20 con el Anexo Técnico
// (numerales 4.1.1, literal a, ii; 4.3 y 5.1.4) y el Acuerdo 270 (art. 7, parágrafo sexto).
// Las comparten la alerta de la portada y la ayuda de la calculadora.
export const CONDICIONES_FORMACION =
  'son de formación pedagógica, didáctica o gestión educativa, los dicta una institución autorizada, se hicieron en los últimos 5 años, el certificado indica más de 100 horas o 4 créditos académicos y terminaron a más tardar el último día de inscripciones';

// El Anexo (numeral 5.1.4) dice «mayor a cien (100) horas o cuatro (4) créditos académicos»: no se resuelve la ambigüedad.
export const NOTA_INTENSIDAD_FORMACION =
  'Un curso de 100 horas exactas no suma. El Anexo pide una intensidad «mayor a cien (100) horas o cuatro (4) créditos académicos» y no aclara si un curso de 4 créditos exactos cumple.';

export const TEXTO_REGLA_FORMACION = `Los cursos de formación continua solo suman si ${CONDICIONES_FORMACION}. ${NOTA_INTENSIDAD_FORMACION} Valen hasta 5 puntos de antecedentes, cerca de 1,5 puntos del puntaje final.`;

// Res. CNSC 11673 de 2026, art. 2, parágrafo segundo, contrastado el 2026-11-21 con el PDF de la CNSC.
export const TEXTO_FECHA_CORTE =
  'Sobre la fecha de corte: según la Res. CNSC 11673 de 2026, la valoración de los casos de personas afectadas por la calamidad «conserva la fecha común de causación de los requisitos prevista en el parágrafo sexto del artículo 7 de los Acuerdos» (art. 2, parágrafo segundo). Ese parágrafo fija el corte en el último día del término de inscripciones. La resolución no precisa si esa fecha común es también el cierre de la modalidad abierta, que la CNSC aún no publica.';
