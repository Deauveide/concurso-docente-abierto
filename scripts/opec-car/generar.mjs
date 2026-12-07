// Escribe concursos/car-2026/datos/opec-car.json (DatosOpecCar) desde las páginas que bajó descargar.mjs:
// solo la modalidad abierta (CONCURSO_ABIERTO y CONCURSO_ABIERTO_DISCAPACIDAD), sin ascenso.
//
// Uso:
//   node scripts/opec-car/generar.mjs <carpeta> <salida.json> <AAAA-MM-DD>
//
// Imprime los totales por modalidad y cuántas opciones quedaron `revisar-en-simo`. Lanza si falta alguna de
// las 33 corporaciones en la modalidad abierta, si hay OPEC repetidas o si un empleo no trae exactamente un
// requisito mínimo (la forma que se conoce de SIMO).

import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { leerEstudio, leerExperiencia, textoPlano } from './leer-requisito.mjs';

/** La consulta de SIMO de la que salen los datos: el proceso CAR 2026, en páginas de 100 (`&page=N&size=100`). */
const API = 'https://simo.cnsc.gov.co/empleos/ofertaPublica/?search_convocatoria=1769658648';

/** Res. CNSC 10567 de 2026: «treinta y tres (33) Corporaciones Autónomas Regionales». */
const CORPORACIONES = 33;

/** @type {Record<string, 'abierto' | 'abierto-discapacidad'>} */
const MODALIDADES = {
  CONCURSO_ABIERTO: 'abierto',
  CONCURSO_ABIERTO_DISCAPACIDAD: 'abierto-discapacidad',
};

/** @param {string} s */
const sinEspacios = (s) => s.replace(/\s+/g, ' ').trim();

/**
 * El texto de estudio para mostrar: cada párrafo de SIMO con los espacios colapsados, separados por una línea
 * en blanco (así `leerEstudio` lo sigue leyendo igual).
 * @param {string} s
 */
const estudioLegible = (s) =>
  s
    .split(/\n\s*\n/)
    .map(sinEspacios)
    .filter(Boolean)
    .join('\n\n');

/** @param {unknown} x @returns {string} */
function equivalenciaComoTexto(x) {
  if (typeof x === 'string') return sinEspacios(x);
  if (x && typeof x === 'object') {
    return Object.entries(x)
      .filter(([k, v]) => k !== 'id' && typeof v === 'string' && v.trim() !== '')
      .map(([, v]) => textoPlano(/** @type {string} */ (v)))
      .join(' — ');
  }
  return String(x);
}

/**
 * @param {any} o un requisito o una alternativa de SIMO
 * @param {'principal' | 'alternativa'} origen
 * @param {number} indice
 */
function opcion(o, origen, indice) {
  const exp = leerExperiencia(o.experiencia ?? '');
  const otros = o.otros ? textoPlano(o.otros) : '';
  return {
    origen,
    indice,
    estudio: estudioLegible(o.estudio ?? ''),
    experiencia: textoPlano(o.experiencia ?? ''),
    otros: otros === '' ? null : otros,
    lectura: leerEstudio(o.estudio ?? ''),
    experienciaMeses: exp.meses,
    tipoExperiencia: exp.tipo,
  };
}

/** @param {string[]} xs */
const unicos = (xs) => [...new Set(xs.filter(Boolean))].sort((a, b) => a.localeCompare(b, 'es'));

/** @param {string} carpeta */
function leerPaginas(carpeta) {
  const archivos = readdirSync(carpeta)
    .filter((f) => /^pagina-\d+\.json$/.test(f))
    .sort();
  if (archivos.length === 0) throw new Error(`no hay páginas en ${carpeta}: corre antes descargar.mjs`);
  return archivos.flatMap((f) => /** @type {any[]} */ (JSON.parse(readFileSync(join(carpeta, f), 'utf8'))));
}

/**
 * @param {string} carpeta
 * @param {string} fecha
 */
function generar(carpeta, fecha) {
  const registros = leerPaginas(carpeta);
  const todasCorporaciones = new Set(registros.map((r) => r.empleo.convocatoria.entidad.nombre));
  const abiertos = registros.filter((r) => r.empleo.convocatoria.tipoProceso in MODALIDADES);

  const repetidas = abiertos.map((r) => r.empleo.id).filter((id, i, xs) => xs.indexOf(id) !== i);
  if (repetidas.length > 0) throw new Error(`OPEC repetidas: ${[...new Set(repetidas)].join(', ')}`);

  const sinUnRequisito = abiertos.filter((r) => r.empleo.requisitosMinimos.length !== 1).map((r) => r.empleo.id);
  if (sinUnRequisito.length > 0) throw new Error(`empleos sin exactamente un requisito mínimo: ${sinUnRequisito.join(', ')}`);

  const empleos = abiertos
    .map((r) => {
      const e = r.empleo;
      const req = e.requisitosMinimos[0];
      const vacantes = /** @type {any[]} */ (e.vacantes);
      return {
        opec: e.id,
        corporacion: sinEspacios(e.convocatoria.entidad.nombre),
        departamentos: unicos(vacantes.map((v) => sinEspacios(v.municipio?.departamento?.nombre ?? ''))),
        municipios: unicos(vacantes.map((v) => sinEspacios(v.municipio?.nombre ?? ''))),
        denominacion: sinEspacios(e.denominacion.nombre),
        codigo: sinEspacios(e.codigoEmpleo),
        grado: sinEspacios(e.gradoNivel.grado),
        nivel: sinEspacios(e.gradoNivel.nivelNombre),
        vacantes: vacantes.reduce((s, v) => s + v.cantidad, 0),
        modalidad: MODALIDADES[e.convocatoria.tipoProceso],
        opciones: [opcion(req, 'principal', 0), ...req.alternativas.map((/** @type {any} */ a, /** @type {number} */ i) => opcion(a, 'alternativa', i + 1))],
        equivalencias: /** @type {unknown[]} */ (req.equivalencias).map(equivalenciaComoTexto).filter(Boolean),
        proposito: sinEspacios(e.descripcion ?? ''),
        funciones: /** @type {any[]} */ (e.funciones).map((f) => sinEspacios(f.descripcion ?? '')).filter(Boolean),
      };
    })
    .sort((a, b) => a.corporacion.localeCompare(b.corporacion, 'es') || a.opec - b.opec);

  const corporaciones = new Set(empleos.map((e) => e.corporacion));
  if (corporaciones.size !== CORPORACIONES) {
    const faltan = [...todasCorporaciones].filter((c) => !corporaciones.has(sinEspacios(c)));
    throw new Error(
      `la modalidad abierta trae ${corporaciones.size} corporaciones, no ${CORPORACIONES}. Sin empleos abiertos: ${faltan.join('; ') || '(ninguna de las descargadas)'}`,
    );
  }

  const convocatorias = [
    ...new Map(
      abiertos.map((r) => {
        const c = r.empleo.convocatoria;
        return [c.id, { id: c.id, corporacion: sinEspacios(c.entidad.nombre), modalidad: MODALIDADES[c.tipoProceso] }];
      }),
    ).values(),
  ].sort((a, b) => a.corporacion.localeCompare(b.corporacion, 'es') || a.modalidad.localeCompare(b.modalidad));

  return {
    consultado_en: fecha,
    fuente: /** @type {const} */ ('simo-opec-car-2026'),
    api: API,
    convocatorias,
    empleos,
  };
}

/** @param {ReturnType<typeof generar>} datos */
function totales(datos) {
  /** @param {typeof datos.empleos} es */
  const cuenta = (es) => ({
    empleos: es.length,
    vacantes: es.reduce((s, e) => s + e.vacantes, 0),
    corporaciones: new Set(es.map((e) => e.corporacion)).size,
  });
  const opciones = datos.empleos.flatMap((e) => e.opciones);
  const revisar = opciones.filter((o) => o.lectura.estado === 'revisar-en-simo').length;
  return {
    total: cuenta(datos.empleos),
    abierto: cuenta(datos.empleos.filter((e) => e.modalidad === 'abierto')),
    abiertoDiscapacidad: cuenta(datos.empleos.filter((e) => e.modalidad === 'abierto-discapacidad')),
    opciones: opciones.length,
    revisarEnSimo: revisar,
    porcentajeRevisar: opciones.length === 0 ? 0 : Math.round((revisar / opciones.length) * 1000) / 10,
  };
}

const [, , carpeta, salida, fecha] = process.argv;
if (!carpeta || !salida || !fecha || !/^\d{4}-\d{2}-\d{2}$/.test(fecha)) {
  console.error('Uso: node scripts/opec-car/generar.mjs <carpeta> <salida.json> <AAAA-MM-DD>');
  process.exit(1);
}
const datos = generar(carpeta, fecha);
writeFileSync(salida, `${JSON.stringify(datos, null, 1)}\n`);
console.log(JSON.stringify(totales(datos), null, 2));
