// Genera concursos/docente-2026/datos/cortes-2022.json: el último puntaje que alcanzó en cada lista de Lengua
// Castellana del concurso de 2022, por entidad y zona.
//
// Uso: node scripts/opec-docente/cortes-2022.mjs <consultado_en AAAA-MM-DD>
//
// Necesita .cache/simo-docente-2022.json (leer-simo-2022.mjs). Del Banco Nacional de Listas solo conserva cifras: las
// filas traen datos personales, que se descartan al leerlas y nunca se imprimen ni se guardan. Se detiene si una lista
// no cuadra con las vacantes de SIMO, si no reconoce una entidad o si no leyó ningún empleo de alguna: nada se
// descarta en silencio.

import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { emparejarEntidad, grupoDe, resumirLista, zonaDe } from './lib/cortes.mjs';

const CARGO = 'DOCENTE DE AULA HUMANIDADES Y LENGUA CASTELLANA';
const DATOS = 'concursos/docente-2026/datos';
const CACHE = '.cache/cortes-2022.json';
const BANCO = 'https://bnle.cnsc.gov.co/services/bnleback/api/';
/** Entidades de 2022 que no están en el concurso de 2026 para población mayoritaria. */
const FUERA_DE_2026 = [/^GOBERNACIÓN DEL CHOCÓ$/];
/** Asumió la educación el 1 de enero de 2023 (Decreto 2022070005269 de Antioquia): en 2022 no podía ofrecer empleos. */
const CERTIFICADAS_DESPUES = ['la-estrella'];

const consultadoEn = process.argv[2];
if (!/^\d{4}-\d{2}-\d{2}$/.test(consultadoEn ?? '')) throw new Error('Falta la fecha de la consulta, AAAA-MM-DD');
const { entidades } = JSON.parse(readFileSync(`${DATOS}/opec-lengua-castellana.json`, 'utf8'));
const simo = JSON.parse(readFileSync('.cache/simo-docente-2022.json', 'utf8'));
const cache = existsSync(CACHE) ? JSON.parse(readFileSync(CACHE, 'utf8')) : {};
const pausa = (ms) => new Promise((r) => setTimeout(r, ms));

async function pedir(ruta, cuerpo, size) {
  const r = await fetch(`${BANCO}${ruta}?page=0&size=${size}`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(cuerpo),
    signal: AbortSignal.timeout(30000),
  });
  if (!r.ok) throw new Error(`${ruta}: HTTP ${r.status}`);
  const filas = await r.json();
  if (!Array.isArray(filas)) throw new Error(`${ruta}: la respuesta no es una lista`);
  if (filas.length >= size) throw new Error(`${ruta}: la respuesta llenó la página de ${size}`);
  return filas;
}

/** Las cifras de la lista del empleo, o null si no tiene lista. */
async function leerLista(empleo, vacantes) {
  const listas = await pedir('consultaGeneralListas', { codigoEmpleo: String(empleo), codigoConvocatoria: null }, 20);
  if (listas.length === 0) return null;
  if (listas.length > 1) throw new Error(`Empleo ${empleo}: ${listas.length} listas; se esperaba una`);
  const filas = await pedir('consultaElegibles', listas[0].publicaElegibleId, 2000);
  return resumirLista(filas, vacantes, empleo);
}

const empleos = Object.entries(simo)
  .filter(([, e]) => e && e.cargo === CARGO && e.vacantes > 0 && zonaDe(e.proceso ?? '') !== null)
  .filter(([, e]) => !FUERA_DE_2026.some((x) => x.test(e.entidad)))
  .map(([id, e]) => {
    const slug = emparejarEntidad(e.entidad, entidades);
    if (!slug) throw new Error(`Empleo ${id}: no se reconoce la entidad «${e.entidad}»`);
    return { empleo: Number(id), slug, zona: zonaDe(e.proceso), grupo: grupoDe(e.proceso), vacantes: e.vacantes };
  });

// «No ofreció este empleo» solo se puede decir de una entidad cuyos otros empleos docentes sí se leyeron.
const leidas = new Set(
  Object.values(simo)
    .filter((e) => e && zonaDe(e.proceso ?? '') !== null)
    .map((e) => emparejarEntidad(e.entidad, entidades)),
);
const sinLeer = entidades.filter((e) => !leidas.has(e.slug) && !CERTIFICADAS_DESPUES.includes(e.slug)).map((e) => e.slug);
if (sinLeer.length > 0) throw new Error(`Sin empleos docentes de 2022 en la lectura: ${sinLeer.join(', ')}`);

const fallos = [];
for (const e of empleos) {
  if (e.empleo in cache) continue;
  try {
    cache[e.empleo] = await leerLista(e.empleo, e.vacantes);
    writeFileSync(CACHE, JSON.stringify(cache));
  } catch (error) {
    fallos.push(`${e.slug}, ${e.zona}: ${error.message}`);
  }
  await pausa(150);
}
if (fallos.length > 0) throw new Error(`No se escribió nada. Listas por revisar:\n${fallos.join('\n')}`);

function zona(slug, cual) {
  const suyos = empleos.filter((e) => e.slug === slug && e.zona === cual);
  if (suyos.length === 0) return { estado: 'no-ofrecio' };
  const listas = suyos
    .filter((e) => cache[e.empleo] !== null)
    .map((e) => ({ empleo: e.empleo, grupo: e.grupo, ...cache[e.empleo] }))
    .sort((a, b) => (a.grupo ?? '').localeCompare(b.grupo ?? '') || a.empleo - b.empleo);
  if (listas.length === 0) return { estado: 'sin-lista', vacantes: suyos.reduce((s, e) => s + e.vacantes, 0) };
  if (listas.length < suyos.length) throw new Error(`${slug}, ${cual}: un empleo tiene lista y otro no`);
  if (listas.length > 1 && listas.some((l) => l.grupo === null)) throw new Error(`${slug}, ${cual}: varias listas sin grupo`);
  return { estado: 'con-lista', listas };
}

const salida = {
  consultado_en: consultadoEn,
  fuentes: ['simo-opec-2022', 'banco-listas-elegibles'],
  cargo: CARGO,
  entidades: entidades.map(({ slug }) => ({ slug, no_rural: zona(slug, 'no_rural'), rural: zona(slug, 'rural') })),
};
writeFileSync(`${DATOS}/cortes-2022.json`, `${JSON.stringify(salida, null, 2)}\n`);
const cuenta = (estado) => salida.entidades.flatMap((e) => [e.no_rural, e.rural]).filter((z) => z.estado === estado).length;
console.log(`${empleos.length} empleos; zonas con lista ${cuenta('con-lista')}, sin lista ${cuenta('sin-lista')}, sin oferta ${cuenta('no-ofrecio')}`);
