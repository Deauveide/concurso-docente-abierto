import { describe, expect, it } from 'vitest';
import type { Hecho } from '../hechos';
import { textoDato } from '../lib/hechos-vista';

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
