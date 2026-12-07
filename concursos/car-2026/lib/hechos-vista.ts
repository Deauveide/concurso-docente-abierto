import { formatearFecha } from '@motor/lib/fechas';
import type { HechosCar, Hecho, PruebaCar, TablaPruebasAcuerdo } from '../hechos';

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

/**
 * El peso de una prueba de una tabla de `HECHOS_CAR`, buscada por su `id` y no por su posición: si alguien reordena
 * las pruebas en hechos.ts, el texto sigue diciendo el peso correcto. Lanza si el `id` falta, se repite o no tiene
 * peso, para que la compilación falle en lugar de mostrar en silencio otra cifra.
 */
export function pesoDe(hecho: Hecho<readonly PruebaCar[]> | Hecho<TablaPruebasAcuerdo>, id: PruebaCar['id']): number {
  const pruebas: readonly PruebaCar[] = Array.isArray(hecho.valor) ? hecho.valor : (hecho.valor as TablaPruebasAcuerdo).pruebas;
  const halladas = pruebas.filter((p) => p.id === id);
  if (halladas.length !== 1) throw new Error(`pesoDe: la tabla tiene ${halladas.length} pruebas con id «${id}»; se esperaba una.`);
  const { peso } = halladas[0];
  if (peso === null) throw new Error(`pesoDe: la prueba «${id}» no tiene peso.`);
  return peso;
}

/**
 * El estado de las inscripciones con la fecha en que se consultaron los avisos de la CNSC: sin ella, el texto
 * parecería vigente aunque haya pasado tiempo.
 */
export function textoInscripciones(hecho: HechosCar['inscripciones']): string {
  return `${hecho.valor.texto} Así consta en los avisos de la CNSC consultados el ${formatearFecha(new Date(hecho.valor.consultadoEn))}.`;
}
