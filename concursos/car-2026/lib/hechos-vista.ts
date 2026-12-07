import type { Hecho } from '../hechos';

/** Lo que se pinta de un hecho: su texto y, si no está verificado, la marca de provisional con lo que falta. */
export interface DatoVista {
  texto: string;
  provisional: string | null;
}

const SIN_NOTA = 'dato sin confirmar en la fuente primaria';

/** Un dato sin confirmar se muestra como provisional, con la nota que dice qué falta (spec §6.3.1). */
export function textoDato(hecho: Hecho<unknown>, texto: string): DatoVista {
  return { texto, provisional: hecho.verificado ? null : `Provisional: ${hecho.nota ?? SIN_NOTA}` };
}
