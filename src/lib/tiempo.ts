import { PAQUETE } from '@concurso/paquete';

/** Tope de una medición: una pregunta que tardó más se considera abandonada y no cuenta. */
export const DURACION_MAXIMA_MS = 15 * 60_000;

/** Verdadero si la duración es un entero mayor que 0 y no pasa el tope. */
export function duracionValida(ms: number): boolean {
  return Number.isInteger(ms) && ms > 0 && ms <= DURACION_MAXIMA_MS;
}

/** Suma `hasta - desde` al tiempo de la pregunta, si es positivo. Devuelve una copia. */
export function acumularTiempo(
  tiempos: Readonly<Record<string, number>>,
  preguntaId: string,
  desde: number,
  hasta: number
): Record<string, number> {
  const copia = { ...tiempos };
  const delta = hasta - desde;
  if (Number.isFinite(delta) && delta > 0) copia[preguntaId] = (copia[preguntaId] ?? 0) + delta;
  return copia;
}

/** `m:ss`, con los minutos sin tope. */
export function formatearCronometro(ms: number): string {
  const total = Math.max(0, Math.floor(ms / 1000));
  const minutos = Math.floor(total / 60);
  const segundos = total % 60;
  return `${minutos}:${String(segundos).padStart(2, '0')}`;
}

export function claveCronometroOculto(): string {
  return `${PAQUETE.almacen.prefijoClaves}:cronometro-oculto:v1`;
}
