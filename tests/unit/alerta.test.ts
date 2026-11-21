import { describe, it, expect } from 'vitest';
import {
  textoCierre,
  CONDICIONES_FORMACION,
  NOTA_INTENSIDAD_FORMACION,
  TEXTO_REGLA_FORMACION,
  TEXTO_FECHA_CORTE,
} from '../../src/lib/alerta';

describe('textoCierre', () => {
  it('redacta cada estado', () => {
    expect(textoCierre({ tipo: 'sin-fecha' })).toBe('La CNSC aún no publica el cierre de inscripciones de la modalidad abierta.');
    expect(textoCierre({ tipo: 'abierto', dias: 1 })).toBe('Falta 1 día para el cierre de inscripciones de la modalidad abierta.');
    expect(textoCierre({ tipo: 'abierto', dias: 56 })).toBe('Faltan 56 días para el cierre de inscripciones de la modalidad abierta.');
    expect(textoCierre({ tipo: 'hoy' })).toBe('Hoy cierran las inscripciones de la modalidad abierta.');
    expect(textoCierre({ tipo: 'cerrado' })).toBe('Las inscripciones de la modalidad abierta ya cerraron.');
  });
});

describe('TEXTO_REGLA_FORMACION', () => {
  it('conserva la regla contrastada con el Anexo Técnico', () => {
    // Texto contrastado el 2026-11-20 con el Anexo Técnico (4.1.1 a) ii, 4.3, 5.1.4) y el Acuerdo 270 (art. 7, parágrafo sexto).
    expect(TEXTO_REGLA_FORMACION).toBe(
      'Los cursos de formación continua solo suman si son de formación pedagógica, didáctica o gestión educativa, los dicta una institución autorizada, se hicieron en los últimos 5 años, el certificado indica más de 100 horas o 4 créditos académicos y terminaron a más tardar el último día de inscripciones. Un curso de 100 horas exactas no suma. El Anexo pide una intensidad «mayor a cien (100) horas o cuatro (4) créditos académicos» y no aclara si un curso de 4 créditos exactos cumple. Valen hasta 5 puntos de antecedentes, cerca de 1,5 puntos del puntaje final.',
    );
  });

  it('reúne las cinco condiciones y la nota de intensidad que comparte con la calculadora', () => {
    expect(TEXTO_REGLA_FORMACION).toContain(CONDICIONES_FORMACION);
    expect(TEXTO_REGLA_FORMACION).toContain(NOTA_INTENSIDAD_FORMACION);
    for (const condicion of [
      'pedagógica, didáctica o gestión educativa',
      'institución autorizada',
      'últimos 5 años',
      'más de 100 horas o 4 créditos',
      'a más tardar el último día de inscripciones',
    ]) {
      expect(CONDICIONES_FORMACION).toContain(condicion);
    }
  });
});

describe('TEXTO_FECHA_CORTE', () => {
  it('cita literalmente la Res. CNSC 11673 de 2026 y no resuelve la ambigüedad', () => {
    expect(TEXTO_FECHA_CORTE).toBe(
      'Sobre la fecha de corte: según la Res. CNSC 11673 de 2026, la valoración de los casos de personas afectadas por la calamidad «conserva la fecha común de causación de los requisitos prevista en el parágrafo sexto del artículo 7 de los Acuerdos» (art. 2, parágrafo segundo). Ese parágrafo fija el corte en el último día del término de inscripciones. La resolución no precisa si esa fecha común es también el cierre de la modalidad abierta, que la CNSC aún no publica.',
    );
  });
});
