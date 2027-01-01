// Revisiones puras de un sitio compilado, sin leer disco: las usa verificar-paquete.mjs y las prueban
// tests/unit/verificaciones.test.ts.

import { atributos } from './paginas-html.mjs';

/** Las direcciones de los atributos href y src de una página. */
export function direcciones(html) {
  const resultado = [];
  for (const [etiqueta] of html.matchAll(/<[a-z][^>]*>/gi)) {
    const attrs = atributos(etiqueta);
    for (const nombre of ['href', 'src']) {
      if (attrs[nombre] !== undefined) resultado.push(attrs[nombre]);
    }
  }
  return resultado;
}

function decodificar(ruta) {
  try {
    return decodeURI(ruta);
  } catch {
    return ruta;
  }
}

/**
 * La ruta interna absoluta de una dirección, sin consulta ni ancla, o `null` si es externa.
 * Las relativas se resuelven contra `pagina` (la ruta absoluta de la página, con la base);
 * `//host/…` es externa salvo que sea el mismo host de `origen`.
 * @param {string} direccion
 * @param {string} pagina
 * @param {string} origen
 * @returns {string | null}
 */
export function resolverEnlace(direccion, pagina, origen) {
  let url;
  try {
    url = new URL(direccion.trim(), new URL(pagina, origen));
  } catch {
    return null;
  }
  if (url.origin !== new URL(origen).origin) return null;
  return decodificar(url.pathname);
}

/**
 * Los enlaces internos que no llevan a nada de la salida, uno por mensaje. Un enlace vale si existe
 * `<ruta>` o `<ruta>index.html` en `archivos` (rutas relativas a la carpeta de salida, con "/").
 * Un enlace interno que no empieza por la base también se nombra: saldría del sitio del paquete.
 * @param {{ ruta: string; html: string }[]} paginas
 * @param {Set<string>} archivos
 * @param {string} base
 * @param {string} origen
 * @returns {string[]}
 */
export function enlacesRotos(paginas, archivos, base, origen) {
  const conBarra = base.endsWith('/') ? base : `${base}/`;
  const motivos = [];
  for (const { ruta, html } of paginas) {
    const vistos = new Set();
    for (const direccion of direcciones(html)) {
      const interna = resolverEnlace(direccion, `${conBarra}${ruta}`, origen);
      if (interna === null || vistos.has(interna)) continue;
      vistos.add(interna);
      if (!interna.startsWith(conBarra)) {
        motivos.push(`${ruta}: el enlace interno "${direccion}" no empieza por ${conBarra}`);
        continue;
      }
      const relativa = interna.slice(conBarra.length);
      if (!archivos.has(relativa) && !archivos.has(`${relativa}index.html`)) {
        motivos.push(`${ruta}: el enlace "${direccion}" lleva a ${interna}, que no está en la salida`);
      }
    }
  }
  return motivos;
}

/** Una palabra justo antes de una etiqueta de texto, o justo después de su cierre. */
const PEGADOS = [
  /[\p{L}\p{N}.,;:)»](?=<(?:a|code|strong|em)\b)/gu,
  /(?<=<\/(?:a|code|strong|em)>)[\p{L}\p{N}]/gu,
];

/**
 * Los enlaces, códigos y negritas que quedaron sin espacio junto a la palabra de al lado. Pasa en los .astro:
 * el compilador quita el salto de línea antes de la etiqueta, y hay que escribir `{' '}`.
 * @param {{ ruta: string; html: string }[]} paginas
 * @returns {string[]}
 */
export function enlacesPegados(paginas) {
  return paginas.flatMap(({ ruta, html }) => {
    const cuerpo = html.slice(Math.max(0, html.search(/<body\b/i))).replace(/<(script|style)\b[\s\S]*?<\/\1>/gi, '');
    return PEGADOS.flatMap((patron) => [...cuerpo.matchAll(patron)])
      .sort((a, b) => a.index - b.index)
      .map((m) => `${ruta}: falta un espacio en «…${cuerpo.slice(Math.max(0, m.index - 29), m.index + 1)}»`);
  });
}

/**
 * Los caminos (`preguntas.0.enunciado`) de los valores string de `valor` que coinciden con algún patrón.
 * No mira las claves.
 * @param {unknown} valor
 * @param {RegExp[]} patrones
 * @returns {string[]}
 */
export function textosAjenosEnJson(valor, patrones) {
  const caminos = [];
  const recorrer = (v, camino) => {
    if (typeof v === 'string') {
      if (patrones.some((p) => p.test(v))) caminos.push(camino.join('.') || '(raíz)');
    } else if (Array.isArray(v)) {
      v.forEach((x, i) => recorrer(x, [...camino, String(i)]));
    } else if (v !== null && typeof v === 'object') {
      for (const [clave, x] of Object.entries(v)) recorrer(x, [...camino, clave]);
    }
  };
  recorrer(valor, []);
  return caminos;
}

/**
 * Las URL del precaché de un `sw.js` de Workbox (`{url:…,revision:…}`). Con `base`, una URL absoluta
 * del sitio (`/concurso-prueba/x/`) queda relativa (`x/`), como las demás; la portada queda `''`.
 * @param {string} sw
 * @param {string} [base]
 * @returns {Set<string>}
 */
export function urlsDelPrecache(sw, base) {
  const conBarra = base === undefined ? null : base.endsWith('/') ? base : `${base}/`;
  const urls = new Set();
  for (const [, , url] of sw.matchAll(/\burl\s*:\s*([`"'])(.*?)\1/g)) {
    urls.add(conBarra !== null && url.startsWith(conBarra) ? url.slice(conBarra.length) : url);
  }
  return urls;
}

/**
 * Las URL del precaché (relativas a la base, como las da `urlsDelPrecache`) que no corresponden a un archivo
 * servible de la salida. Una URL que termina en "/" es servible solo si existe su `index.html` (la portada,
 * `''`, si existe `index.html`); `404/` nunca lo es, porque GitHub Pages lo responde con 404. Cualquier otra
 * URL debe existir tal cual. Basta una no servible para que Workbox no instale el service worker: el sitio no
 * abriría sin conexión. La portada se nombra "(portada)".
 * @param {Set<string>} precache
 * @param {Iterable<string>} archivos rutas relativas de la salida
 * @returns {string[]}
 */
export function noServiblesEnPrecache(precache, archivos) {
  const existen = new Set(archivos);
  return [...precache]
    .filter((url) => {
      if (url === '404/') return true;
      if (url === '' || url.endsWith('/')) return !existen.has(`${url}index.html`);
      return !existen.has(url);
    })
    .map((url) => (url === '' ? '(portada)' : url));
}

/** Las formas en que Workbox puede precachear un archivo: su ruta y, si es una página, su carpeta. */
function formasEnPrecache(archivo) {
  if (archivo === 'index.html') return [archivo, ''];
  if (archivo.endsWith('/index.html')) return [archivo, archivo.slice(0, -'index.html'.length)];
  if (archivo.endsWith('.html')) return [archivo, `${archivo.slice(0, -'.html'.length)}/`];
  return [archivo];
}

/**
 * Los `.html` y `.json` de `archivos` que no están en el precaché. Workbox omite en silencio lo que
 * pasa de 2 MiB, y una página que no está ahí no abre sin conexión. No exige el `404.html` de la raíz:
 * astro.config.mjs lo deja fuera del precaché porque GitHub Pages responde 404 a `404/` y, con él dentro,
 * el service worker no se instala.
 * @param {string[]} archivos
 * @param {Set<string>} precache
 * @returns {string[]}
 */
export function faltanEnPrecache(archivos, precache) {
  return archivos
    .filter((a) => a.endsWith('.html') || a.endsWith('.json'))
    .filter((a) => a !== '404.html')
    .filter((a) => !formasEnPrecache(a).some((forma) => precache.has(forma)));
}
