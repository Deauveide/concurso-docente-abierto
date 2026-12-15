/**
 * Clave de localStorage del progreso del cálculo rápido. Vive aparte del generador para que
 * «Borrar mi progreso» (en Mi ruta, el diagnóstico, el simulacro y el cuestionario) no lo descargue.
 */
export function claveCalculo(prefijo: string): string {
  return `${prefijo}:calculo-rapido:v1`;
}
