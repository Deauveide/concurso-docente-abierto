// Compila los paquetes que se publican juntos en GitHub Pages y los combina en un solo artefacto,
// dist-publicacion/: el docente en la raíz y cada otro paquete en su subruta (el CAR en car/).
//
// Uso:
//   node scripts/construir-publicacion.mjs
//
// Falla (código 1, con el motivo) si:
//   - la base de un paquete no es la de la raíz más "/<subruta>" (sus enlaces y su service worker
//     apuntarían a otra parte);
//   - algún build falla;
//   - la salida de la raíz ya trae un archivo o carpeta con el nombre de una subruta (se pisarían).

import { spawnSync } from 'node:child_process';
import { cpSync, existsSync, rmSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { leerPaqueteJson } from '../src/motor/elegir-paquete.mjs';

const RAIZ = fileURLToPath(new URL('..', import.meta.url));
const SALIDA = 'dist-publicacion';

/**
 * Los paquetes que se publican y dónde: la entrada con `subruta: ''` es la raíz del sitio.
 * @type {ReadonlyArray<Readonly<{ id: string; subruta: string }>>}
 */
export const PUBLICACION = Object.freeze([
  Object.freeze({ id: 'docente-2026', subruta: '' }),
  Object.freeze({ id: 'car-2026', subruta: 'car' }),
]);

/**
 * Dónde compila cada paquete y a qué carpeta de dist-publicacion/ va. Lanza si falta la base de un
 * paquete o si una base no es la de la raíz más "/<subruta>".
 * @param {{ id: string; base: string }[]} paquetes
 * @param {ReadonlyArray<{ id: string; subruta: string }>} [publicacion]
 * @returns {{ id: string; outDir: string; destino: string }[]}
 */
export function planDePublicacion(paquetes, publicacion = PUBLICACION) {
  const baseDe = (id) => {
    const paquete = paquetes.find((p) => p.id === id);
    if (!paquete) throw new Error(`falta la base del paquete ${id}, que está en la publicación`);
    return paquete.base;
  };
  const raices = publicacion.filter((e) => e.subruta === '');
  if (raices.length !== 1) {
    throw new Error(`la publicación debe tener una sola entrada raíz (subruta ''), tiene ${raices.length}`);
  }
  const baseRaiz = baseDe(raices[0].id);
  return publicacion.map(({ id, subruta }) => {
    const base = baseDe(id);
    if (subruta !== '') {
      const esperada = `${baseRaiz}/${subruta}`;
      if (base !== esperada) {
        throw new Error(`la base de ${id} es "${base}" y debe ser "${esperada}" (base de la raíz más "/${subruta}")`);
      }
    }
    return { id, outDir: `dist-${id}`, destino: subruta === '' ? SALIDA : `${SALIDA}/${subruta}` };
  });
}

/**
 * La salida de la raíz no puede traer ya un archivo o carpeta con el nombre de una subruta: al combinar,
 * uno pisaría al otro.
 * @param {string} carpetaRaiz
 * @param {string[]} subrutas
 * @returns {string[]} los motivos; vacío si no hay colisiones
 */
export function revisarColisiones(carpetaRaiz, subrutas) {
  return subrutas
    .filter((subruta) => existsSync(join(carpetaRaiz, subruta)))
    .map((subruta) => `la salida de la raíz (${carpetaRaiz}) ya trae "${subruta}", que es la subruta de otro paquete`);
}

function compilar(id, outDir) {
  rmSync(join(RAIZ, outDir), { recursive: true, force: true });
  console.log(`Compilando ${id} en ${outDir}/ …`);
  const astro = join(RAIZ, 'node_modules', 'astro', 'bin', 'astro.mjs');
  const r = spawnSync(process.execPath, [astro, 'build', '--outDir', outDir], {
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

function construir() {
  const paquetes = PUBLICACION.map(({ id }) => ({ id, base: leerPaqueteJson(id, RAIZ).sitio.base }));
  const plan = planDePublicacion(paquetes);

  for (const { id, outDir } of plan) {
    const fallo = compilar(id, outDir);
    if (fallo) return [fallo];
  }

  const raiz = plan.find((p) => p.destino === SALIDA);
  const subrutas = PUBLICACION.map((e) => e.subruta).filter((s) => s !== '');
  const colisiones = revisarColisiones(join(RAIZ, raiz.outDir), subrutas);
  if (colisiones.length > 0) return colisiones;

  rmSync(join(RAIZ, SALIDA), { recursive: true, force: true });
  // La raíz primero: las subrutas se copian dentro de ella.
  for (const { outDir, destino } of [raiz, ...plan.filter((p) => p !== raiz)]) {
    cpSync(join(RAIZ, outDir), join(RAIZ, destino), { recursive: true });
    console.log(`${outDir}/ → ${destino}/`);
  }
  return [];
}

function main() {
  let motivos;
  try {
    motivos = construir();
  } catch (e) {
    motivos = [e instanceof Error ? e.message : String(e)];
  }
  if (motivos.length > 0) {
    console.error('FAIL construir-publicacion:');
    for (const m of motivos) console.error(`  - ${m}`);
    return 1;
  }
  console.log(`PASS construir-publicacion: ${SALIDA}/`);
  return 0;
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  process.exitCode = main();
}
