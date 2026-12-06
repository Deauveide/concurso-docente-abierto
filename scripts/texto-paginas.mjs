// Extrae el texto de cada página compilada para probar que un cambio no altera lo que se lee.
//
// Uso:
//   node scripts/texto-paginas.mjs <carpeta-dist> <salida.json>
//     Escribe { [rutaRelativa]: { titulo, descripcion, texto } } con una entrada por cada .html.
//   node scripts/texto-paginas.mjs --comparar <a.json> <b.json>
//     Imprime las rutas que faltan, las que sobran y las que cambian; sale con 1 si hay diferencias.

import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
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

function textoPlano(html) {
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

function atributos(etiqueta) {
  const resultado = {};
  for (const [, nombre, , dobles, simples, sueltas] of etiqueta.matchAll(
    /([^\s=<>/"']+)\s*=\s*("([^"]*)"|'([^']*)'|([^\s"'>]+))/g,
  )) {
    resultado[nombre.toLowerCase()] = dobles ?? simples ?? sueltas;
  }
  return resultado;
}

function extraerPagina(html) {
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

function extraerCarpeta(carpeta) {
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

function primerTramoDistinto(a, b, margen = 60) {
  let i = 0;
  while (i < a.length && i < b.length && a[i] === b[i]) i++;
  const inicio = Math.max(0, i - margen);
  const prefijo = inicio > 0 ? '…' : '';
  return {
    antes: prefijo + a.slice(inicio, i + margen),
    despues: prefijo + b.slice(inicio, i + margen),
  };
}

function comparar(rutaA, rutaB) {
  const a = JSON.parse(readFileSync(rutaA, 'utf8'));
  const b = JSON.parse(readFileSync(rutaB, 'utf8'));
  const faltan = Object.keys(a).filter((ruta) => !(ruta in b)).sort();
  const sobran = Object.keys(b).filter((ruta) => !(ruta in a)).sort();
  const cambian = [];
  for (const ruta of Object.keys(a).filter((r) => r in b).sort()) {
    for (const campo of ['titulo', 'descripcion', 'texto']) {
      if (a[ruta][campo] !== b[ruta][campo]) {
        cambian.push({ ruta, campo, ...primerTramoDistinto(a[ruta][campo], b[ruta][campo]) });
      }
    }
  }

  for (const ruta of faltan) console.log(`Falta: ${ruta}`);
  for (const ruta of sobran) console.log(`Sobra: ${ruta}`);
  for (const { ruta, campo, antes, despues } of cambian) {
    console.log(`Cambia: ${ruta} (${campo})\n  antes:   ${antes}\n  después: ${despues}`);
  }

  const total = faltan.length + sobran.length + cambian.length;
  if (total === 0) {
    console.log(`Sin diferencias: ${Object.keys(a).length} páginas iguales.`);
    return 0;
  }
  console.log(`${faltan.length} faltan, ${sobran.length} sobran, ${cambian.length} cambios.`);
  return 1;
}

function main(args) {
  if (args[0] === '--comparar' && args.length === 3) {
    return comparar(args[1], args[2]);
  }
  if (args.length === 2 && !args[0].startsWith('--')) {
    const paginas = extraerCarpeta(args[0]);
    writeFileSync(args[1], `${JSON.stringify(paginas, null, 2)}\n`, 'utf8');
    console.log(`${Object.keys(paginas).length} páginas escritas en ${args[1]}.`);
    return 0;
  }
  console.error(
    'Uso:\n  node scripts/texto-paginas.mjs <carpeta-dist> <salida.json>\n'
      + '  node scripts/texto-paginas.mjs --comparar <a.json> <b.json>',
  );
  return 2;
}

process.exitCode = main(process.argv.slice(2));
