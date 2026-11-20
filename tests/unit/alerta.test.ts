import { describe, it, expect } from 'vitest';
import { textoCierre, TEXTO_REGLA_FORMACION } from '../../src/lib/alerta';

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
    // Texto contrastado el 2026-11-20 con la definición de "Educación Continua" del Anexo Técnico.
    expect(TEXTO_REGLA_FORMACION).toBe('Los cursos de formación continua solo suman si son de formación pedagógica, didáctica o gestión educativa, los dicta una institución autorizada, se hicieron en los últimos 5 años, el certificado indica más de 100 horas o 4 créditos académicos y terminaron a más tardar el último día de inscripciones. Un curso de 100 horas exactas no suma. Valen hasta 5 puntos de antecedentes, cerca de 1,5 puntos del puntaje final.');
  });
});
