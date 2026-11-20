/** Une una base (p. ej. `/concurso-docente-abierto/`) con una ruta, normalizando barras. */
export function unirRuta(base: string, ruta: string): string {
  const segmentos = [...base.split('/'), ...ruta.split('/')].filter((s) => s !== '');
  if (segmentos.length === 0) return '/';
  const ultimo = segmentos[segmentos.length - 1];
  const esArchivo = /\.[A-Za-z0-9]+$/.test(ultimo);
  return `/${segmentos.join('/')}${esArchivo ? '' : '/'}`;
}

/** Enlace interno que respeta el prefijo `base` de Astro. */
export function enlace(ruta: string): string {
  return unirRuta(import.meta.env.BASE_URL, ruta);
}
