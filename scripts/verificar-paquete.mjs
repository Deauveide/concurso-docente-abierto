// Compila un paquete de concurso en dist-<id>/ y revisa que el sitio sea solo suyo.
//
// Uso:
//   node scripts/verificar-paquete.mjs <id>
//
// Falla (código 1, con el motivo) si:
//   - `sitio.urlBase` no termina en `sitio.base`;
//   - para un id distinto de docente-2026, `almacen.progreso` o `almacen.prefijoClaves` no contienen
//     el id o coinciden con los de otro paquete de concursos/ (compartirían el progreso guardado);
//   - el build falla;
//   - para un id distinto de docente-2026, alguna página muestra "docente" o "Lengua Castellana"
//     o enlaza a /herramientas/antecedentes/ o a /entidades/ (Review Focus 4);
//   - el manifiesto no tiene start_url y scope iguales a <base>/, o algún enlace interno
//     no empieza por la base del paquete (Review Focus 5);
//   - falta la portada (index.html), la página de inicio del entrenamiento o la práctica de algún componente.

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
 * Lo que el paquete declara y se puede revisar sin compilar: la dirección pública y,
 * fuera del docente, que su almacén sea solo suyo (spec §7.1).
 */
async function revisarDeclaracion(id, sitio, paquete) {
  const motivos = [];
  const sinBarra = (s) => s.replace(/\/+$/, '');
  if (!sinBarra(sitio.urlBase).endsWith(sinBarra(sitio.base))) {
    motivos.push(`paquete.json: sitio.urlBase "${sitio.urlBase}" no termina en sitio.base "${sitio.base}"`);
  }
  if (id === ID_DOCENTE) return motivos;
  const { almacen } = paquete;
  for (const campo of ['progreso', 'prefijoClaves']) {
    if (!almacen[campo].includes(id)) {
      motivos.push(`paquete.ts: almacen.${campo} es "${almacen[campo]}" y no contiene el id "${id}"`);
    }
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

  const paquete = await paqueteDe(id);
  const declaracion = await revisarDeclaracion(id, sitio, paquete);
  if (declaracion.length > 0) return declaracion;

  const fallo = compilar(id, salida);
  if (fallo) return [fallo];

  // Páginas que todo paquete debe tener.
  const componentes = paquete.componentes.map((c) => c.id);
  const obligatorias = [
    'index.html',
    'entrenar/index.html',
    ...componentes.map((c) => `entrenar/practica/${c}/index.html`),
  ];
  for (const ruta of obligatorias) {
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
