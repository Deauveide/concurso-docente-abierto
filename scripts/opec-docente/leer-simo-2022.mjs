// Lee en SIMO los empleos del concurso docente de 2022 y guarda en .cache/ solo entidad, proceso, cargo y vacantes.
//
// Uso: node scripts/opec-docente/leer-simo-2022.mjs <desde> <hasta>
//
// Dos lecturas a la vez, con pausa. Se puede cortar y repetir: sigue con los números que falten. Un número que no
// existe queda en null; lo que falla por otra causa no se guarda, y al final dice cuántos quedaron pendientes.

import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';

const CACHE = '.cache/simo-docente-2022.json';
const [desde, hasta] = process.argv.slice(2).map(Number);
if (!(desde > 0 && hasta >= desde)) throw new Error('Uso: node scripts/opec-docente/leer-simo-2022.mjs <desde> <hasta>');

mkdirSync('.cache', { recursive: true });
const cache = existsSync(CACHE) ? JSON.parse(readFileSync(CACHE, 'utf8')) : {};
const cola = [];
for (let n = desde; n <= hasta; n++) if (!(n in cache)) cola.push(n);
const pausa = (ms) => new Promise((r) => setTimeout(r, ms));
const guardar = () => writeFileSync(CACHE, JSON.stringify(cache));
let leidos = 0;

async function leer(n, ultimo) {
  const r = await fetch(`https://simo.cnsc.gov.co/empleos/${n}`, { signal: AbortSignal.timeout(15000) });
  // SIMO responde 500 cuando el número no existe: se pregunta otra vez para no confundirlo con una falla pasajera.
  if (r.status === 500 && ultimo) return null;
  if (!r.ok) throw new Error(`HTTP ${r.status}`);
  const texto = await r.text();
  if (texto.trim() === '') return null;
  const e = JSON.parse(texto);
  return {
    entidad: e.convocatoria?.entidad?.nombre ?? null,
    proceso: e.convocatoria?.nombre ?? null,
    cargo: e.denominacion?.nombre ?? null,
    vacantes: (e.vacantes ?? []).reduce((s, v) => s + (Number(v.cantidad) || 0), 0),
  };
}

async function trabajador() {
  while (cola.length > 0) {
    const n = cola.shift();
    for (let intento = 1; intento <= 3; intento++) {
      try {
        cache[n] = await leer(n, intento === 3);
        break;
      } catch (e) {
        if (intento === 3) console.log(`${n}: ${e.message}`);
        await pausa(400 * intento);
      }
    }
    if (++leidos % 200 === 0) guardar();
    await pausa(150);
  }
}
await Promise.all([trabajador(), trabajador()]);
guardar();
let pendientes = 0;
for (let n = desde; n <= hasta; n++) if (!(n in cache)) pendientes++;
console.log(`leídos ${leidos}, pendientes ${pendientes}, en caché ${Object.keys(cache).length}`);
if (pendientes > 0) process.exitCode = 1;
