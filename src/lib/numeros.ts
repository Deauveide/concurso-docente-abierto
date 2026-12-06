/**
 * Lee un número escrito por una persona en Colombia: acepta coma o punto decimal.
 * Vacío es 0. Devuelve null si no es un número válido o es negativo.
 */
export function leerNumero(texto: string): number | null {
  const limpio = texto.trim();
  if (limpio === '') return 0;
  if (!/^\d+([.,]\d+)?$/.test(limpio)) return null;
  const n = Number(limpio.replace(',', '.'));
  return Number.isFinite(n) ? n : null;
}

/** Formatea con coma decimal (es-CO) y máximo 2 decimales. */
export function formatearNumero(x: number): string {
  return new Intl.NumberFormat('es-CO', { maximumFractionDigits: 2 }).format(x);
}

/** Trunca a 2 decimales sin el error de coma flotante (2.35 sigue siendo 2.35). */
export function truncar2(x: number): number {
  return Math.trunc(Number((x * 100).toFixed(6))) / 100;
}
