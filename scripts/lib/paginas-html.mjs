// Extracción del texto visible de las páginas compiladas: la comparten texto-paginas.mjs y verificar-paquete.mjs.

import { readdirSync, readFileSync } from 'node:fs';
import { join, sep } from 'node:path';

const ENTIDADES = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ' };

function decodificarEntidades(texto) {
  return texto.replace(/&(#x[0-9a-f]+|#[0-9]+|[a-z]+);/gi, (entidad, cuerpo) => {
    if (cuerpo[0] === '#') {
      const codigo = cuerpo[1] === 'x' || cuerpo[1] === 'X'
        ? Number.parseInt(cuerpo.slice(2), 16)
        : Number.parseInt(cuerpo.slice(1), 10);
      return String.fromCodePoint(codigo);
    }
    return ENTIDADES[cuerpo.toLowerCase()] ?? entidad;
  });
}

function colapsar(texto) {
  return texto.replace(/\s+/g, ' ').trim();
}

export function textoPlano(html) {
  return colapsar(
    decodificarEntidades(
      html
        .replace(/<!--[\s\S]*?-->/g, ' ')
        .replace(/<script\b[^>]*>[\s\S]*?<\/script\s*>/gi, ' ')
        .replace(/<style\b[^>]*>[\s\S]*?<\/style\s*>/gi, ' ')
        .replace(/<[^>]*>/g, ' '),
    ),
  );
}

export function atributos(etiqueta) {
  const resultado = {};
  for (const [, nombre, , dobles, simples, sueltas] of etiqueta.matchAll(
    /([^\s=<>/"']+)\s*=\s*("([^"]*)"|'([^']*)'|([^\s"'>]+))/g,
  )) {
    resultado[nombre.toLowerCase()] = dobles ?? simples ?? sueltas;
  }
  return resultado;
}

export function extraerPagina(html) {
  const titulo = html.match(/<title\b[^>]*>([\s\S]*?)<\/title\s*>/i)?.[1] ?? '';
  const meta = [...html.matchAll(/<meta\b[^>]*>/gi)]
    .map(([etiqueta]) => atributos(etiqueta))
    .find((attrs) => attrs.name?.toLowerCase() === 'description');
  const cuerpo = html.match(/<body\b[^>]*>([\s\S]*)<\/body\s*>/i)?.[1]
    ?? html.replace(/<head\b[^>]*>[\s\S]*?<\/head\s*>/i, ' ');
  return {
    titulo: colapsar(decodificarEntidades(titulo)),
    descripcion: colapsar(decodificarEntidades(meta?.content ?? '')),
    texto: textoPlano(cuerpo),
  };
}

export function extraerCarpeta(carpeta) {
  const rutas = readdirSync(carpeta, { recursive: true })
    .map(String)
    .filter((ruta) => ruta.endsWith('.html'))
    .map((ruta) => ruta.split(sep).join('/'))
    .sort();
  const paginas = {};
  for (const ruta of rutas) {
    paginas[ruta] = extraerPagina(readFileSync(join(carpeta, ruta), 'utf8'));
  }
  return paginas;
}
