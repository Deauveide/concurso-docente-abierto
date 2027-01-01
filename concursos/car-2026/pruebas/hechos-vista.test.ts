import { describe, expect, it } from 'vitest';
import { HECHOS_CAR, type Hecho } from '../hechos';
import { pesoDe, textoDato, textoInscripciones } from '../lib/hechos-vista';

const base = { valor: 1, cita: 'cita', fuentes: ['f'] } as const;

describe('textoDato', () => {
  it('un hecho no verificado se marca como provisional con su nota', () => {
    const hecho: Hecho<number> = { ...base, verificado: false, nota: 'falta el acuerdo' };
    expect(textoDato(hecho, 'Son 33 corporaciones.')).toEqual({
      texto: 'Son 33 corporaciones.',
      provisional: 'Provisional: falta el acuerdo',
    });
  });

  it('un hecho verificado no lleva marca, aunque tenga nota', () => {
    const hecho: Hecho<number> = { ...base, verificado: true, nota: 'contexto' };
    expect(textoDato(hecho, 'Son 33 corporaciones.')).toEqual({ texto: 'Son 33 corporaciones.', provisional: null });
  });

  it('un hecho no verificado sin nota dice igual que es provisional', () => {
    const hecho: Hecho<number> = { ...base, verificado: false };
    expect(textoDato(hecho, 'x').provisional).toBe('Provisional: dato sin confirmar en la fuente primaria');
  });
});

describe('pesoDe', () => {
  it('busca el peso por id, no por posición, en listas y en tablas de acuerdo', () => {
    expect(pesoDe(HECHOS_CAR.pruebasPorGrupo['con-experiencia'], 'antecedentes')).toBe(20);
    expect(pesoDe(HECHOS_CAR.pruebasReservaDiscapacidad, 'antecedentes')).toBe(10);
    expect(pesoDe(HECHOS_CAR.porCorporacion.cvc.pruebasEjecucionConAntecedentes, 'antecedentes')).toBe(20);
  });

  it('lanza si el id no está en la tabla', () => {
    expect(() => pesoDe(HECHOS_CAR.pruebasPorGrupo['sin-experiencia'], 'antecedentes')).toThrow(/antecedentes/);
  });

  it('lanza si el id se repite, porque no sabría cuál peso mostrar', () => {
    expect(() => pesoDe(HECHOS_CAR.variantesEjecucion.codechoco, 'ejecucion')).toThrow(/ejecucion/);
  });

  it('lanza si la prueba no tiene peso', () => {
    const hecho = { valor: [{ id: 'funcional', nombre: 'F', caracter: 'eliminatoria', peso: null, minimo: 65 }], cita: 'c', fuentes: ['f'], verificado: true } as const;
    expect(() => pesoDe(hecho, 'funcional')).toThrow(/peso/);
  });
});

describe('textoInscripciones (F-5)', () => {
  it('pone junto al estado la fecha en que se consultaron los avisos de la CNSC', () => {
    const hecho = { ...HECHOS_CAR.inscripciones, valor: { ...HECHOS_CAR.inscripciones.valor, texto: 'Están aplazadas.', consultadoEn: '2026-12-07' } };
    expect(textoInscripciones(hecho)).toBe('Están aplazadas. Así consta en los avisos de la CNSC consultados el 7 de diciembre de 2026.');
  });
});

describe('aviso de inscripciones del CAR', () => {
  it('no da por vigente un plazo que ya pasó', () => {
    const { texto, consultadoEn } = HECHOS_CAR.inscripciones.valor;
    expect(consultadoEn >= '2027-01-01').toBe(true);
    expect(texto).toContain('Esa fecha ya pasó');
    expect(texto).not.toContain('se extiende hasta');
  });
});
