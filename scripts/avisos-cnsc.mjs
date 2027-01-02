// Dice qué avisos publicó la CNSC desde la última vez, en los dos concursos del sitio.
//
// Uso: npm run avisos
//
// Recuerda lo visto en .cache/avisos-cnsc.json. No publica ni cambia datos: si un aviso trae fechas de inscripción, se
// cargan a mano en `concurso.ts`. Si no puede leer una página, lo dice y termina con error.

import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';

const ESTADO = '.cache/avisos-cnsc.json';
const BASE = 'https://www.cnsc.gov.co/convocatorias/';
const AVISOS = '?field_tipo_de_contenido_convocat_target_id=64';
const PAGINAS = {
  'docente-2026': `${BASE}docentes-y-directivos-docentes-2026${AVISOS}`,
  'car-2026': `${BASE}corporaciones-autonomas-regionales-car${AVISOS}`,
};

const ENTIDADES = { amp: '&', quot: '"', lt: '<', gt: '>', nbsp: ' ', '#039': "'" };
const texto = (html) =>
  html
    .replace(/<[^>]+>/g, '')
    .replace(/&(amp|quot|lt|gt|nbsp|#039);/g, (_, e) => ENTIDADES[e])
    .replace(/\s+/g, ' ')
    .trim();

/** Los avisos de la página, del más reciente al más antiguo. */
export function extraerAvisos(html) {
  const bloques = html.split(/<div class="class-header"/).slice(1);
  if (bloques.length === 0) throw new Error('La página no trae ningún aviso: cambió o no cargó bien');
  return bloques.map((bloque) => {
    const titulo = texto(/<button[^>]*>([\s\S]*?)<\/button>/.exec(bloque)?.[1] ?? '');
    const fecha = /<time datetime="(\d{4}-\d{2}-\d{2})/.exec(bloque)?.[1];
    if (!titulo || !fecha) throw new Error(`Un aviso no trae título o fecha: «${titulo}»`);
    return { titulo, fecha };
  });
}

const clave = (a) => `${a.fecha} ${a.titulo}`;

export function avisosNuevos(vistos, actuales) {
  const ya = new Set(vistos.map(clave));
  return actuales.filter((a) => !ya.has(clave(a)));
}

async function principal() {
  const estado = existsSync(ESTADO) ? JSON.parse(readFileSync(ESTADO, 'utf8')) : {};
  for (const [concurso, url] of Object.entries(PAGINAS)) {
    try {
      const r = await fetch(url, { signal: AbortSignal.timeout(30000) });
      if (!r.ok) throw new Error(`HTTP ${r.status}`);
      const actuales = extraerAvisos(await r.text());
      const nuevos = avisosNuevos(estado[concurso] ?? [], actuales);
      console.log(`${concurso}: ${nuevos.length === 0 ? 'sin avisos nuevos' : `${nuevos.length} sin ver`} (${url})`);
      for (const a of nuevos) console.log(`  ${a.fecha}  ${a.titulo}`);
      estado[concurso] = actuales;
    } catch (e) {
      console.error(`${concurso}: no se pudo leer. ${e.message}`);
      process.exitCode = 1;
    }
  }
  mkdirSync('.cache', { recursive: true });
  writeFileSync(ESTADO, JSON.stringify(estado, null, 2));
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) await principal();
