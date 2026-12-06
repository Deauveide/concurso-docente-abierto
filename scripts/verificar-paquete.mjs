// Compila un paquete de concurso en dist-<id>/ y revisa que el sitio sea solo suyo.
//
// Uso:
//   node scripts/verificar-paquete.mjs <id>
//
// Falla (código 1, con el motivo) si:
//   - el build falla;
//   - para un id distinto de docente-2026, alguna página muestra "docente" o "Lengua Castellana"
//     o enlaza a /herramientas/antecedentes/ o a /entidades/ (Review Focus 4);
//   - el manifiesto no tiene start_url y scope iguales a <base>/, o algún enlace interno
//     no empieza por la base del paquete (Review Focus 5);
//   - falta la página de inicio del entrenamiento o la práctica de algún componente.

import { spawnSync } from 'node:child_process';
import { existsSync, readFileSync, readdirSync, rmSync } from 'node:fs';
import { join, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { runnerImport } from 'vite';
import { idConcursoActivo, leerPaqueteJson } from '../src/motor/elegir-paquete.mjs';
import { atributos, extraerPagina } from './lib/paginas-html.mjs';

const RAIZ = fileURLToPath(new URL('..', import.meta.url));
const ID_DOCENTE = 'docente-2026';
const TEXTOS_DOCENTES = [/docente/i, /lengua castellana/i];
const RUTAS_DOCENTES = ['/herramientas/antecedentes/', '/entidades/'];

/** Los componentes de práctica del paquete: salen de su `paquete.ts`, que se carga con Vite por los alias. */
async function componentesDe(id) {
  const { module } = await runnerImport(join(RAIZ, 'concursos', id, 'paquete.ts'), {
    configFile: false,
    logLevel: 'error',
    resolve: { alias: { '@motor': join(RAIZ, 'src'), '@concurso': join(RAIZ, 'concursos', id) } },
  });
  return module.PAQUETE.componentes.map((c) => c.id);
}

function compilar(id, salida) {
  rmSync(join(RAIZ, salida), { recursive: true, force: true });
  console.log(`Compilando ${id} en ${salida}/ …`);
  const astro = join(RAIZ, 'node_modules', 'astro', 'bin', 'astro.mjs');
  const r = spawnSync(process.execPath, [astro, 'build', '--outDir', salida], {
    cwd: RAIZ,
    env: { ...process.env, CONCURSO: id, NO_COLOR: '1', FORCE_COLOR: '0' },
    stdio: ['ignore', 'pipe', 'pipe'],
    encoding: 'utf8',
  });
  // En Windows un build fallido puede salir con 127 (aserción de libuv al cerrar Node): basta con que no sea 0.
  if (r.status !== 0) {
    const cola = `${r.stdout ?? ''}${r.stderr ?? ''}`.trim().split('\n').slice(-15).join('\n');
    return `el build de ${id} falló (código ${r.status ?? r.signal}):\n${cola}`;
  }
  return null;
}

/** Las direcciones de los atributos href y src de una página. */
function direcciones(html) {
  const resultado = [];
  for (const [etiqueta] of html.matchAll(/<[a-z][^>]*>/gi)) {
    const attrs = atributos(etiqueta);
    for (const nombre of ['href', 'src']) {
      if (attrs[nombre] !== undefined) resultado.push(attrs[nombre]);
    }
  }
  return resultado;
}

/** La ruta de una dirección del propio sitio, o null si es externa, un ancla o relativa. */
function rutaInterna(direccion, origen) {
  if (direccion.startsWith('//')) return null;
  if (direccion.startsWith('/')) return direccion;
  if (/^https?:\/\//i.test(direccion)) {
    const url = new URL(direccion);
    return url.origin === origen ? url.pathname : null;
  }
  return null;
}

async function verificar(id) {
  const motivos = [];
  try {
    idConcursoActivo({ CONCURSO: id }, RAIZ);
  } catch (e) {
    return [e.message];
  }
  const { sitio } = leerPaqueteJson(id, RAIZ);
  const base = `${sitio.base}/`;
  const origen = new URL(sitio.urlBase).origin;
  const salida = `dist-${id}`;
  const carpeta = join(RAIZ, salida);

  const fallo = compilar(id, salida);
  if (fallo) return [fallo];

  // Páginas que todo paquete debe tener.
  const componentes = await componentesDe(id);
  for (const ruta of ['entrenar/index.html', ...componentes.map((c) => `entrenar/practica/${c}/index.html`)]) {
    if (!existsSync(join(carpeta, ruta))) motivos.push(`falta la página ${ruta}`);
  }

  // Manifiesto.
  const rutaManifiesto = join(carpeta, 'manifest.webmanifest');
  if (!existsSync(rutaManifiesto)) {
    motivos.push('falta manifest.webmanifest');
  } else {
    const manifiesto = JSON.parse(readFileSync(rutaManifiesto, 'utf8'));
    for (const campo of ['start_url', 'scope']) {
      if (manifiesto[campo] !== base) {
        motivos.push(`manifest.webmanifest: ${campo} es "${manifiesto[campo]}", se esperaba "${base}"`);
      }
    }
  }

  // Cada página: rastros del docente y enlaces fuera de la base.
  const paginas = readdirSync(carpeta, { recursive: true })
    .map(String)
    .filter((ruta) => ruta.endsWith('.html'))
    .map((ruta) => ruta.split(sep).join('/'))
    .sort();
  for (const ruta of paginas) {
    const html = readFileSync(join(carpeta, ruta), 'utf8');
    if (id !== ID_DOCENTE) {
      const { titulo, descripcion, texto } = extraerPagina(html);
      for (const [campo, valor] of Object.entries({ titulo, descripcion, texto })) {
        for (const patron of TEXTOS_DOCENTES) {
          const m = valor.match(patron);
          if (m) {
            const desde = Math.max(0, m.index - 40);
            motivos.push(`${ruta} (${campo}) dice "${m[0]}": …${valor.slice(desde, m.index + 40)}…`);
          }
        }
      }
    }
    for (const direccion of direcciones(html)) {
      const interna = rutaInterna(direccion, origen);
      if (interna === null) continue;
      if (!interna.startsWith(base)) {
        motivos.push(`${ruta}: el enlace interno "${direccion}" no empieza por ${base}`);
      }
      if (id !== ID_DOCENTE && RUTAS_DOCENTES.some((r) => interna.includes(r))) {
        motivos.push(`${ruta}: enlaza a una página del docente, "${direccion}"`);
      }
    }
  }

  console.log(`${paginas.length} páginas revisadas en ${salida}/.`);
  return motivos;
}

async function main(args) {
  if (args.length !== 1) {
    console.error('Uso: node scripts/verificar-paquete.mjs <id>');
    return 2;
  }
  const [id] = args;
  const motivos = await verificar(id);
  if (motivos.length > 0) {
    console.error(`FAIL ${id}:`);
    for (const m of motivos) console.error(`  - ${m}`);
    return 1;
  }
  console.log(`PASS ${id}`);
  return 0;
}

process.exitCode = await main(process.argv.slice(2));
