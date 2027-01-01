/** El texto en `max` caracteres o menos: corta en una palabra completa y agrega «…» solo si cortó. */
export function recortar(texto: string, max: number): string {
  if (texto.length <= max) return texto;
  const cabe = texto.slice(0, max - 1);
  // Si el corte cae dentro de una palabra, se quita entera, salvo que sea la única.
  const enPalabra = /\S/.test(texto[max - 1]) && /\s/.test(cabe);
  const entero = enPalabra ? cabe.replace(/\s\S*$/, '') : cabe;
  return `${entero.replace(/[\s,;:]+$/, '')}…`;
}

/** «Tienes 7 preguntas por corregir», para Mi ruta y «Mis errores». */
export function textoPorCorregir(n: number): string {
  return `Tienes ${n} ${n === 1 ? 'pregunta' : 'preguntas'} por corregir`;
}

/** El texto con punto final, salvo que ya termine en un signo de cierre, aunque después venga una comilla. */
export function conPuntoFinal(texto: string): string {
  return /[.!?…][»”")]*$/.test(texto) ? texto : `${texto}.`;
}
