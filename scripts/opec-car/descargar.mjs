// Descarga de SIMO, página por página y en serie, todas las OPEC del proceso «PROCESO DE SELECCION
// CORPORACIONES AUTÓNOMAS REGIONALES CAR». La modalidad (abierto, abierto con discapacidad, ascenso) viene
// en cada empleo (`empleo.convocatoria.tipoProceso`); `generar.mjs` toma solo las dos abiertas. La API no
// tiene un listado público de las convocatorias por corporación: se enumeran desde los empleos.
//
// El registro del listado ya trae funciones, propósito y requisitos, así que no se pide el detalle de
// cada empleo: son unas 14 peticiones de 100 registros.
//
// Uso:
//   node --use-system-ca scripts/opec-car/descargar.mjs <carpeta>
//
// Si se corta, retoma: no vuelve a pedir las páginas que ya están en la carpeta. Las descargas crudas
// van a .cache/simo-car/, fuera de git.

import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

/** El proceso CAR 2026 en SIMO (convocatorias/visiblesOpec/ofertasEmpleo/list). */
const CONVOCATORIA_CAR = 1769658648;
const TAM = 100;
const PAUSA_MS = 3000;
const INTENTOS = 4;
const CABECERAS = { Accept: 'application/json', Referer: 'https://simo.cnsc.gov.co/' };

/** @param {number} ms */
const espera = (ms) => new Promise((r) => setTimeout(r, ms));

/** @param {number} page */
function urlPagina(page) {
  return `https://simo.cnsc.gov.co/empleos/ofertaPublica/?page=${page}&size=${TAM}&search_convocatoria=${CONVOCATORIA_CAR}`;
}

/**
 * Pide una página con reintentos y devuelve su texto y el total declarado en `content-range`.
 * @param {number} page
 * @returns {Promise<{ texto: string; total: number }>}
 */
async function pedir(page) {
  const url = urlPagina(page);
  for (let intento = 1; ; intento++) {
    try {
      const res = await fetch(url, { headers: CABECERAS });
      if (res.status !== 200) throw new Error(`HTTP ${res.status} en ${url}`);
      const rango = res.headers.get('content-range') ?? '';
      const m = /\/(\d+)$/.exec(rango);
      if (!m) throw new Error(`sin content-range en ${url}`);
      return { texto: await res.text(), total: Number(m[1]) };
    } catch (e) {
      if (intento >= INTENTOS) throw e;
      const msg = e instanceof Error ? e.message : String(e);
      console.log(`  página ${page}, intento ${intento} falló (${msg}); espero ${intento * 10} s`);
      await espera(intento * 10000);
    }
  }
}

/** @param {string} carpeta */
async function descargar(carpeta) {
  mkdirSync(carpeta, { recursive: true });
  const archivoMeta = join(carpeta, 'meta.json');
  /** @type {{ total: number; peticiones: number } | null} */
  let meta = existsSync(archivoMeta) ? JSON.parse(readFileSync(archivoMeta, 'utf8')) : null;
  let total = meta?.total ?? Infinity;
  let peticiones = 0;
  for (let page = 0; page * TAM < total; page++) {
    const archivo = join(carpeta, `pagina-${String(page).padStart(3, '0')}.json`);
    if (existsSync(archivo)) {
      console.log(`página ${page}: ya estaba`);
      continue;
    }
    const r = await pedir(page);
    peticiones++;
    total = r.total;
    const datos = JSON.parse(r.texto);
    if (!Array.isArray(datos)) throw new Error(`la página ${page} no es una lista`);
    writeFileSync(archivo, r.texto);
    meta = { total, peticiones: (meta?.peticiones ?? 0) + 1 };
    writeFileSync(archivoMeta, JSON.stringify(meta));
    console.log(`página ${page}: ${datos.length} registros (total ${total})`);
    await espera(PAUSA_MS);
  }
  console.log(`listo: total declarado ${total}; peticiones en esta corrida ${peticiones}; acumuladas ${meta?.peticiones ?? 0}`);
}

const [, , carpeta] = process.argv;
if (!carpeta) {
  console.error('Uso: node --use-system-ca scripts/opec-car/descargar.mjs <carpeta>');
  process.exit(1);
}
await descargar(carpeta);
