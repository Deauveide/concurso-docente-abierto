// Servidor estático mínimo, sin dependencias, para las e2e de los paquetes: monta cada carpeta de salida
// bajo su base, como GitHub Pages.
//
// Uso:
//   node scripts/servir-estatico.mjs <puerto> <prefijo>=<carpeta>...
//   node scripts/servir-estatico.mjs 4322 /concurso-prueba=dist-prueba

import { createReadStream, existsSync, statSync } from 'node:fs';
import { createServer } from 'node:http';
import { extname, join, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const TIPOS = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.webmanifest': 'application/manifest+json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.ico': 'image/x-icon',
  '.txt': 'text/plain; charset=utf-8',
  '.xml': 'application/xml; charset=utf-8',
  '.woff2': 'font/woff2',
  '.pdf': 'application/pdf',
};

function esArchivo(ruta) {
  return existsSync(ruta) && statSync(ruta).isFile();
}

function enviar(res, estado, ruta) {
  res.writeHead(estado, { 'content-type': TIPOS[extname(ruta).toLowerCase()] ?? 'application/octet-stream' });
  createReadStream(ruta)
    .on('error', () => res.destroy())
    .pipe(res);
}

function noEncontrado(res, carpeta) {
  const pagina = carpeta ? join(carpeta, '404.html') : null;
  if (pagina && esArchivo(pagina)) return enviar(res, 404, pagina);
  res.writeHead(404, { 'content-type': 'text/plain; charset=utf-8' });
  res.end('404: no encontrado');
}

/**
 * Sirve cada carpeta bajo su prefijo (`/concurso-prueba`). Una ruta que termina en "/" sirve su
 * `index.html`; una carpeta sin "/" final redirige a la que la lleva; lo demás da 404.
 * @param {{ prefijo: string; carpeta: string }[]} montajes
 * @param {number} puerto
 * @returns {import('node:http').Server}
 */
export function servirEstatico(montajes, puerto) {
  const normalizados = montajes.map(({ prefijo, carpeta }) => ({
    prefijo: `/${prefijo.replace(/^\/+|\/+$/g, '')}`,
    carpeta: resolve(carpeta),
  }));
  const servidor = createServer((req, res) => {
    let ruta;
    try {
      ruta = decodeURIComponent(new URL(req.url ?? '/', 'http://localhost').pathname);
    } catch {
      return noEncontrado(res, null);
    }
    const montaje = normalizados.find((m) => ruta === m.prefijo || ruta.startsWith(`${m.prefijo}/`));
    if (!montaje) return noEncontrado(res, null);
    if (ruta === montaje.prefijo) {
      res.writeHead(301, { location: `${montaje.prefijo}/` });
      return res.end();
    }
    const destino = resolve(montaje.carpeta, `.${ruta.slice(montaje.prefijo.length)}`);
    if (destino !== montaje.carpeta && !destino.startsWith(montaje.carpeta + sep)) {
      return noEncontrado(res, montaje.carpeta);
    }
    if (ruta.endsWith('/')) {
      const indice = join(destino, 'index.html');
      return esArchivo(indice) ? enviar(res, 200, indice) : noEncontrado(res, montaje.carpeta);
    }
    if (esArchivo(destino)) return enviar(res, 200, destino);
    if (esArchivo(join(destino, 'index.html'))) {
      res.writeHead(301, { location: `${ruta}/` });
      return res.end();
    }
    return noEncontrado(res, montaje.carpeta);
  });
  servidor.listen(puerto, '127.0.0.1');
  return servidor;
}

function main(args) {
  const [puerto, ...pares] = args;
  const montajes = pares.map((par) => {
    const i = par.indexOf('=');
    return i > 0 ? { prefijo: par.slice(0, i), carpeta: par.slice(i + 1) } : null;
  });
  if (!/^\d+$/.test(puerto ?? '') || montajes.length === 0 || montajes.includes(null)) {
    console.error('Uso: node scripts/servir-estatico.mjs <puerto> <prefijo>=<carpeta>...');
    process.exitCode = 2;
    return;
  }
  for (const { carpeta } of montajes) {
    if (!existsSync(carpeta)) {
      console.error(`No existe la carpeta ${carpeta}.`);
      process.exitCode = 1;
      return;
    }
  }
  const servidor = servirEstatico(montajes, Number(puerto));
  servidor.once('listening', () => {
    for (const { prefijo, carpeta } of montajes) {
      console.log(`Sirviendo ${carpeta} en http://127.0.0.1:${puerto}${prefijo.replace(/\/?$/, '/')}`);
    }
  });
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main(process.argv.slice(2));
}
