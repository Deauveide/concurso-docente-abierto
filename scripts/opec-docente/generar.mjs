// Genera concursos/docente-2026/datos/opec-cargos.json: los cargos docentes y directivos del proceso 2026, con los
// títulos que admite cada uno (literales de SIMO) y sus vacantes por entidad y modalidad.
//
// Uso: node scripts/opec-docente/generar.mjs <carpeta con pagina-*.json> <consultado_en AAAA-MM-DD>
//
// Los datos de cada entidad (slug, departamento, tipo y acuerdo) salen de opec-lengua-castellana.json. Falla si las
// OPEC de un mismo cargo no piden lo mismo, si aparece un cargo o una entidad desconocida o si un título no se sabe
// clasificar: nada se descarta en silencio.

import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const DATOS = 'concursos/docente-2026/datos';

/** Nombre en SIMO → id, nombre legible, tipo y numeral de la Res. MEN 3842 de 2022. */
const CARGOS = {
  'DOCENTE DE PREESCOLAR': ['preescolar', 'Docente de preescolar', 'aula', '2.1.4.1'],
  'DOCENTE DE PRIMARIA': ['primaria', 'Docente de primaria', 'aula', '2.1.4.2'],
  'DOCENTE DE AULA MATEMÁTICAS': ['matematicas', 'Docente de matemáticas', 'aula', '2.1.4.3'],
  'DOCENTE DE AULA CIENCIAS SOCIALES, HISTORIA, GEOGRAFÍA, CONSTITUCIÓN POLÍTICA Y DEMOCRACIA': ['ciencias-sociales', 'Docente de ciencias sociales', 'aula', '2.1.4.4'],
  'DOCENTE DE AULA HUMANIDADES Y LENGUA CASTELLANA': ['lengua-castellana', 'Docente de humanidades y lengua castellana', 'aula', '2.1.4.5'],
  'DOCENTE DE AULA CIENCIAS NATURALES Y EDUCACIÓN AMBIENTAL': ['ciencias-naturales', 'Docente de ciencias naturales y educación ambiental', 'aula', '2.1.4.6'],
  'DOCENTE DE AULA CIENCIAS NATURALES QUÍMICA': ['quimica', 'Docente de química', 'aula', '2.1.4.7'],
  'DOCENTE DE AULA CIENCIAS NATURALES FÍSICA': ['fisica', 'Docente de física', 'aula', '2.1.4.8'],
  'DOCENTE DE AULA TECNOLOGÍA E INFORMÁTICA': ['tecnologia-e-informatica', 'Docente de tecnología e informática', 'aula', '2.1.4.9'],
  'DOCENTE DE AULA IDIOMA EXTRANJERO INGLES': ['ingles', 'Docente de inglés', 'aula', '2.1.4.10'],
  'DOCENTE DE AULA EDUCACIÓN RELIGIOSA': ['religion', 'Docente de educación religiosa', 'aula', '2.1.4.11'],
  'DOCENTE DE AULA EDUCACIÓN ARTÍSTICA - DANZAS': ['danzas', 'Docente de educación artística: danzas', 'aula', '2.1.4.12'],
  'DOCENTE DE AULA EDUCACIÓN ARTÍSTICA - ARTES PLÁSTICAS': ['artes-plasticas', 'Docente de educación artística: artes plásticas', 'aula', '2.1.4.13'],
  'DOCENTE DE AULA EDUCACIÓN ARTÍSTICA - ARTES ESCÉNICAS': ['artes-escenicas', 'Docente de educación artística: artes escénicas', 'aula', '2.1.4.14'],
  'DOCENTE DE AULA EDUCACIÓN ARTÍSTICA - MÚSICA': ['musica', 'Docente de educación artística: música', 'aula', '2.1.4.15'],
  'DOCENTE DE AULA EDUCACIÓN FÍSICA, RECREACIÓN Y DEPORTE': ['educacion-fisica', 'Docente de educación física, recreación y deporte', 'aula', '2.1.4.16'],
  'DOCENTE DE AULA EDUCACIÓN ÉTICA Y VALORES HUMANOS': ['etica', 'Docente de educación ética y valores humanos', 'aula', '2.1.4.17'],
  'DOCENTE DE ÁREA CIENCIAS ECONÓMICAS Y POLÍTICAS': ['ciencias-economicas', 'Docente de ciencias económicas y políticas', 'aula', '2.1.4.18'],
  'DOCENTE DE AULA FILOSOFÍA': ['filosofia', 'Docente de filosofía', 'aula', '2.1.4.19'],
  'DOCENTE ORIENTADOR': ['orientador', 'Docente orientador', 'orientador', '2.2.4'],
  RECTOR: ['rector', 'Rector', 'directivo', '1.2.2.1'],
  'DIRECTOR RURAL': ['director-rural', 'Director rural', 'directivo', '1.2.2.2'],
  COORDINADOR: ['coordinador', 'Coordinador', 'directivo', '1.3.2'],
};

const clave = (s) => s.normalize('NFD').replace(/\p{M}/gu, '').toUpperCase().replace(/[^A-Z ]/g, ' ').replace(/\s+/g, ' ').trim();
const limpiar = (s) => s.replace(/\s+/g, ' ').trim().replace(/[.,]$/, '');

/** Una opción del requisito (principal o alternativa) → sus títulos, cada uno con su vía. */
function leerTitulos(estudio) {
  const partes = estudio.trim().split(/\n+/);
  const encabezado = /:\s*$/.test(partes[0]) ? partes.shift().trim() : '';
  const deProfesional = /^TÍTULO PROFESIONAL UNIVERSITARIO/.test(encabezado);
  const deLicenciatura = /^LICENCIA/.test(encabezado);
  return partes
    .map((p) => limpiar(p.replace(/^Ó\s*,?\s*/, '')))
    .filter(Boolean)
    .map((texto) => {
      const cualquiera = /CUALQUIER/.test(texto) || texto === 'LICENCIADO EN EDUCACIÓN';
      const via = /^NORMALISTA/.test(texto)
        ? 'normalista'
        : /^TECN[OÓ]LOG(ÍA|O) EN EDUCACIÓN$/.test(texto)
          ? 'tecnologia'
          : /^LICENCIA/.test(texto) || deLicenciatura
            ? 'licenciatura'
            : /^PROFESIONAL NO LICENCIADO/.test(texto) || deProfesional
              ? 'profesional'
              : null;
      if (via === null) throw new Error(`título sin vía conocida: «${texto}»`);
      return { via, texto, cualquiera };
    });
}

const [, , carpeta, consultadoEn] = process.argv;
if (!carpeta || !/^\d{4}-\d{2}-\d{2}$/.test(consultadoEn ?? '')) {
  console.error('Uso: node scripts/opec-docente/generar.mjs <carpeta> <AAAA-MM-DD>');
  process.exit(1);
}

const registros = readdirSync(carpeta)
  .filter((f) => /^pagina-\d+\.json$/.test(f))
  .sort()
  .flatMap((f) => JSON.parse(readFileSync(join(carpeta, f), 'utf8')));
if (new Set(registros.map((r) => r.id)).size !== registros.length) throw new Error('OPEC repetidas');

const base = JSON.parse(readFileSync(join(DATOS, 'opec-lengua-castellana.json'), 'utf8')).entidades;
const porLugar = new Map(base.map((e) => [clave(e.entidad.replace('Secretaría de Educación de ', '')), e]));
const lugarSimo = (nombre) => {
  const lugar = clave(
    nombre
      .replace(/^SECRETAR[IÍ]A DE EDUCACI[OÓ]N (Y CULTURA )?/, '')
      .replace(/^(DEPARTAMENTO|DEPARTAMENTAL|MUNICIPIO|MUNICIPAL|DISTRITO ESPECIAL|DISTRITO TUR[IÍ]STICO Y CULTURAL|DISTRITAL|DISTRITO)\s+/, '')
      .replace(/^(DE|DEL)\s+/, '')
      .replace(/ - ANTIOQUIA$/, ''),
  );
  return lugar;
};
const COLEGIO = { slug: 'colegio-de-boyaca', entidad: 'Colegio de Boyacá', departamento: 'Boyacá', tipo_etc: 'colegio', acuerdo_url: null };

const cargos = new Map();
const entidades = new Map(base.map(({ vacantes: _v, ...e }) => [e.slug, { ...e, cargos: {} }]));
for (const r of registros) {
  const e = r.empleo;
  const def = CARGOS[e.denominacion.nombre];
  if (!def) throw new Error(`cargo desconocido: ${e.denominacion.nombre}`);
  const [id, nombre, tipo, numeral] = def;
  if (e.requisitosMinimos.length !== 1) throw new Error(`la OPEC ${r.id} tiene ${e.requisitosMinimos.length} requisitos`);
  const opciones = [e.requisitosMinimos[0], ...e.requisitosMinimos[0].alternativas];
  const titulos = opciones.flatMap((o) => leerTitulos(o.estudio));
  const experiencias = new Set(opciones.map((o) => o.experiencia.trim()));
  if (experiencias.size !== 1) throw new Error(`la OPEC ${r.id} pide experiencias distintas por opción`);
  const [exp] = experiencias;
  const experiencia = exp === 'NO REQUIERE EXPERIENCIA' ? null : exp.replace(/\r/g, '').replace(/^EXPERIENCIA PROFESIONAL( MÍNIMA)?\s+/, '').replace(/\n{2,}/g, '\n');
  const cargo = { id, nombre, tipo, numeral, titulos, experiencia };
  const previo = cargos.get(id);
  if (previo && JSON.stringify(previo) !== JSON.stringify(cargo)) throw new Error(`la OPEC ${r.id} no pide lo mismo que las demás de ${nombre}`);
  cargos.set(id, cargo);

  const nombreEntidad = e.convocatoria.entidad.nombre;
  let entidad;
  if (/COLEGIO DE BOYAC/.test(nombreEntidad)) {
    if (!entidades.has(COLEGIO.slug)) entidades.set(COLEGIO.slug, { ...COLEGIO, cargos: {} });
    entidad = entidades.get(COLEGIO.slug);
  } else {
    const lugar = lugarSimo(nombreEntidad);
    const hallada = porLugar.get(lugar) ?? porLugar.get(`${lugar} DE INDIAS`);
    if (!hallada) throw new Error(`entidad desconocida: ${nombreEntidad}`);
    entidad = entidades.get(hallada.slug);
  }
  const vacantes = e.vacantes.reduce((s, v) => s + v.cantidad, 0);
  const par = (entidad.cargos[id] ??= [0, 0]);
  if (e.convocatoria.tipoProceso === 'CONCURSO_ABIERTO') par[0] += vacantes;
  else if (e.convocatoria.tipoProceso === 'CONCURSO_ABIERTO_DISCAPACIDAD') par[1] += vacantes;
  else throw new Error(`modalidad inesperada en la OPEC ${r.id}: ${e.convocatoria.tipoProceso}`);
}
for (const def of Object.values(CARGOS)) if (!cargos.has(def[0])) throw new Error(`falta el cargo ${def[1]}`);

const lista = [...entidades.values()];
const total = (i) => lista.reduce((s, e) => s + Object.values(e.cargos).reduce((t, p) => t + p[i], 0), 0);
const datos = {
  consultado_en: consultadoEn,
  fuente: 'simo-opec-cargos-2026',
  total_abiertas: total(0),
  total_reservadas: total(1),
  cargos: Object.values(CARGOS).map(([id]) => cargos.get(id)),
  entidades: lista,
};
writeFileSync(join(DATOS, 'opec-cargos.json'), JSON.stringify(datos, null, 1) + '\n');
console.log(`${registros.length} OPEC, ${datos.cargos.length} cargos, ${lista.length} entidades, ${datos.total_abiertas} abiertas y ${datos.total_reservadas} reservadas`);
const viejo = new Map(base.map((e) => [e.slug, e.vacantes]));
for (const e of lista) if (viejo.has(e.slug) && viejo.get(e.slug) !== (e.cargos['lengua-castellana']?.[0] ?? 0)) console.log('cambió Lengua Castellana en', e.slug, viejo.get(e.slug), '→', e.cargos['lengua-castellana']?.[0] ?? 0);
