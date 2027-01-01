// Compila un paquete de concurso en dist-<id>/ y revisa que el sitio sea solo suyo.
//
// Uso:
//   node scripts/verificar-paquete.mjs <id>
//
// Falla (código 1, con el motivo) si:
//   - `paquete.json` no cumple el contrato (esquema de src/motor/esquema-paquete.mjs);
//   - falta `concursos/<id>/contrato.check.ts`;
//   - para un id distinto de docente-2026, `almacen.progreso` no empieza por "<id>-",
//     `almacen.prefijoClaves` no es el id o alguno coincide con el de otro paquete de concursos/
//     (compartirían el progreso guardado; el docente conserva cd-progreso y cd, spec §7.1);
//   - con entrenamiento, `componentes` está vacío; sin él, no lo está;
//   - el build falla;
//   - falta la portada (index.html); con entrenamiento, falta entrenar/index.html, la práctica de algún
//     componente o su banco (entrenar/banco/<c>.json) no tiene preguntas; sin entrenamiento, la salida
//     tiene entrenar/ o aprende/;
//   - el manifiesto no tiene start_url y scope iguales a <base>/;
//   - algún enlace interno (href o src) no empieza por la base o no lleva a nada de la salida;
//   - algún enlace, código o negrita queda pegado a la palabra de al lado (falta un `{' '}` en el .astro);
//   - para un id distinto de docente-2026, alguna página muestra "docente" o "Lengua Castellana",
//     o algún .json de entrenar/ lo dice en un valor;
//   - algún .html o .json no está en el precaché de sw.js (Workbox omite en silencio lo que pasa de 2 MiB);
//   - alguna URL del precaché no es un archivo servible (`404/`, o una carpeta `X/` sin `X/index.html`):
//     GitHub Pages la responde con 404 y el service worker no se instala.

import { spawnSync } from 'node:child_process';
import { existsSync, readFileSync, readdirSync, rmSync } from 'node:fs';
import { join, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { runnerImport } from 'vite';
import { idConcursoActivo, leerPaqueteJson } from '../src/motor/elegir-paquete.mjs';
import { extraerPagina } from './lib/paginas-html.mjs';
import {
  enlacesPegados,
  enlacesRotos,
  faltanEnPrecache,
  noServiblesEnPrecache,
  textosAjenosEnJson,
  urlsDelPrecache,
} from './lib/verificaciones.mjs';

const RAIZ = fileURLToPath(new URL('..', import.meta.url));
const ID_DOCENTE = 'docente-2026';
const TEXTOS_DOCENTES = [/docente/i, /lengua castellana/i];

/** El `PAQUETE` de `concursos/<id>/paquete.ts`, que se carga con Vite por los alias. */
async function paqueteDe(id) {
  const { module } = await runnerImport(join(RAIZ, 'concursos', id, 'paquete.ts'), {
    configFile: false,
    logLevel: 'error',
    resolve: { alias: { '@motor': join(RAIZ, 'src'), '@concurso': join(RAIZ, 'concursos', id) } },
  });
  return module.PAQUETE;
}

/** Los ids de los demás paquetes de concursos/ (carpetas con paquete.json y paquete.ts). */
function otrosPaquetes(id) {
  const carpeta = join(RAIZ, 'concursos');
  return readdirSync(carpeta, { withFileTypes: true })
    .filter((e) => e.isDirectory() && e.name !== id)
    .map((e) => e.name)
    .filter((otro) => ['paquete.json', 'paquete.ts'].every((f) => existsSync(join(carpeta, otro, f))))
    .sort();
}

/**
 * Lo que el paquete declara y se puede revisar sin compilar: el contrato de tipos, los componentes
 * según la capacidad de entrenamiento y, fuera del docente, que su almacén sea solo suyo (spec §7.1).
 */
async function revisarDeclaracion(id, json, paquete) {
  const motivos = [];
  if (!existsSync(join(RAIZ, 'concursos', id, 'contrato.check.ts'))) {
    motivos.push(`falta concursos/${id}/contrato.check.ts, que revisa el paquete contra el contrato del motor`);
  }
  const conEntrenamiento = json.capacidades.entrenamiento;
  if (conEntrenamiento && paquete.componentes.length === 0) {
    motivos.push('paquete.ts: capacidades.entrenamiento es true, pero componentes está vacío');
  }
  if (!conEntrenamiento && paquete.componentes.length > 0) {
    motivos.push('paquete.ts: capacidades.entrenamiento es false, pero componentes no está vacío');
  }
  if (id === ID_DOCENTE) return motivos;
  const { almacen } = paquete;
  if (!almacen.progreso.startsWith(`${id}-`)) {
    motivos.push(`paquete.ts: almacen.progreso es "${almacen.progreso}" y no empieza por "${id}-"`);
  }
  if (almacen.prefijoClaves !== id) {
    motivos.push(`paquete.ts: almacen.prefijoClaves es "${almacen.prefijoClaves}" y debe ser el id "${id}"`);
  }
  for (const otro of otrosPaquetes(id)) {
    const ajeno = (await paqueteDe(otro)).almacen;
    for (const campo of ['progreso', 'prefijoClaves']) {
      if (almacen[campo] === ajeno[campo]) {
        motivos.push(`paquete.ts: almacen.${campo} "${almacen[campo]}" es el mismo del paquete ${otro}`);
      }
    }
  }
  return motivos;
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

/** Las páginas y bancos que la salida debe tener, y lo que no debe tener, según el entrenamiento. */
function revisarSalida(carpeta, archivos, json, paquete) {
  const motivos = [];
  if (!archivos.includes('index.html')) motivos.push('falta la página index.html');
  if (!json.capacidades.entrenamiento) {
    for (const prefijo of ['entrenar/', 'aprende/']) {
      if (archivos.some((a) => a.startsWith(prefijo))) {
        motivos.push(`capacidades.entrenamiento es false, pero la salida tiene ${prefijo}`);
      }
    }
    return motivos;
  }
  const componentes = paquete.componentes.map((c) => c.id);
  for (const ruta of ['entrenar/index.html', ...componentes.map((c) => `entrenar/practica/${c}/index.html`)]) {
    if (!archivos.includes(ruta)) motivos.push(`falta la página ${ruta}`);
  }
  for (const c of componentes) {
    const ruta = `entrenar/banco/${c}.json`;
    if (!archivos.includes(ruta)) {
      motivos.push(`falta el banco ${ruta}`);
      continue;
    }
    const { preguntas } = JSON.parse(readFileSync(join(carpeta, ruta), 'utf8'));
    if (!Array.isArray(preguntas) || preguntas.length === 0) {
      motivos.push(`el banco ${ruta} no tiene preguntas`);
    }
  }
  return motivos;
}

/** Fuera del docente: ni las páginas ni los .json del motor dicen "docente" o "Lengua Castellana". */
function revisarTextosAjenos(carpeta, archivos) {
  const motivos = [];
  for (const ruta of archivos.filter((a) => a.endsWith('.html'))) {
    const { titulo, descripcion, texto } = extraerPagina(readFileSync(join(carpeta, ruta), 'utf8'));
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
  for (const ruta of archivos.filter((a) => a.startsWith('entrenar/') && a.endsWith('.json'))) {
    const datos = JSON.parse(readFileSync(join(carpeta, ruta), 'utf8'));
    for (const camino of textosAjenosEnJson(datos, TEXTOS_DOCENTES)) {
      motivos.push(`${ruta}: ${camino} dice "docente" o "Lengua Castellana"`);
    }
  }
  return motivos;
}

async function verificar(id) {
  let json;
  try {
    idConcursoActivo({ CONCURSO: id }, RAIZ);
    json = leerPaqueteJson(id, RAIZ);
  } catch (e) {
    return [e instanceof Error ? e.message : String(e)];
  }
  const { sitio } = json;
  const base = `${sitio.base}/`;
  const origen = new URL(sitio.urlBase).origin;
  const salida = `dist-${id}`;
  const carpeta = join(RAIZ, salida);

  const paquete = await paqueteDe(id);
  const declaracion = await revisarDeclaracion(id, json, paquete);
  if (declaracion.length > 0) return declaracion;

  const fallo = compilar(id, salida);
  if (fallo) return [fallo];

  const archivos = readdirSync(carpeta, { recursive: true, withFileTypes: true })
    .filter((e) => e.isFile())
    .map((e) => join(e.parentPath, e.name).slice(carpeta.length + 1).split(sep).join('/'))
    .sort();
  const motivos = revisarSalida(carpeta, archivos, json, paquete);

  // Manifiesto.
  if (!archivos.includes('manifest.webmanifest')) {
    motivos.push('falta manifest.webmanifest');
  } else {
    const manifiesto = JSON.parse(readFileSync(join(carpeta, 'manifest.webmanifest'), 'utf8'));
    for (const campo of ['start_url', 'scope']) {
      if (manifiesto[campo] !== base) {
        motivos.push(`manifest.webmanifest: ${campo} es "${manifiesto[campo]}", se esperaba "${base}"`);
      }
    }
  }

  // Enlaces internos: empiezan por la base y llevan a algo de la salida.
  const paginas = archivos
    .filter((ruta) => ruta.endsWith('.html'))
    .map((ruta) => ({ ruta, html: readFileSync(join(carpeta, ruta), 'utf8') }));
  motivos.push(...enlacesRotos(paginas, new Set(archivos), base, origen));
  motivos.push(...enlacesPegados(paginas));

  if (id !== ID_DOCENTE) motivos.push(...revisarTextosAjenos(carpeta, archivos));

  // Precaché: lo que no está ahí no abre sin conexión.
  if (!archivos.includes('sw.js')) {
    motivos.push('falta sw.js');
  } else {
    const precache = urlsDelPrecache(readFileSync(join(carpeta, 'sw.js'), 'utf8'), base);
    for (const ruta of faltanEnPrecache(archivos, precache)) {
      motivos.push(`${ruta} no está en el precaché de sw.js (¿pasa de 2 MiB?): no abrirá sin conexión`);
    }
    for (const url of noServiblesEnPrecache(precache, archivos)) {
      motivos.push(`sw.js precachea "${url}", que no es un archivo servible (en GitHub Pages da 404): el service worker no se instalará`);
    }
  }

  console.log(`${paginas.length} páginas y ${archivos.length} archivos revisados en ${salida}/.`);
  return motivos;
}

async function main(args) {
  if (args.length !== 1) {
    console.error('Uso: node scripts/verificar-paquete.mjs <id>');
    return 2;
  }
  const [id] = args;
  let motivos;
  try {
    motivos = await verificar(id);
  } catch (e) {
    motivos = [e instanceof Error ? e.message : String(e)];
  }
  if (motivos.length > 0) {
    console.error(`FAIL ${id}:`);
    for (const m of motivos) console.error(`  - ${m}`);
    return 1;
  }
  console.log(`PASS ${id}`);
  return 0;
}

process.exitCode = await main(process.argv.slice(2));
