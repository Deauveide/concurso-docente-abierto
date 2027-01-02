// Funciones puras de los puntajes de 2022. De las filas del Banco Nacional de Listas solo se leen el puntaje, la
// posición de mérito y si hubo una novedad: nada más sale de aquí.

/**
 * Una lista → sus cifras. El corte es el puntaje del último puesto que cubrían las vacantes ofrecidas (SIMO).
 * La marca de mérito del Banco casi siempre dice lo mismo; cambia cuando alguien renuncia o la lista se usa para más
 * vacantes, y entonces la fila trae una novedad. Si no coincide y no hay novedades, se detiene: algo no cuadra.
 */
export function resumirLista(filas, vacantes, empleo) {
  const fallo = (motivo) => new Error(`Empleo ${empleo}: ${motivo}`);
  const lista = filas
    .map((f) => ({ puntaje: f.puntaje, merito: f.posicionMerito === true, novedad: Boolean(f.tipoNovedad) }))
    .sort((a, b) => b.puntaje - a.puntaje);
  if (lista.length === 0) throw fallo('la lista está vacía');
  if (!lista.every((f) => Number.isFinite(f.puntaje))) throw fallo('hay un puntaje que no es un número');
  const cubiertos = Math.min(vacantes, lista.length);
  const corte = lista[cubiertos - 1].puntaje;
  const conMerito = lista.filter((f) => f.merito);
  const coincide = conMerito.length === cubiertos && conMerito.every((f) => f.puntaje >= corte);
  if (!coincide && !lista.some((f) => f.novedad)) {
    throw fallo(`las marcas de mérito no coinciden con ${vacantes} vacantes y ${lista.length} en lista`);
  }
  return { vacantes, en_lista: lista.length, corte, alcanzo_toda: cubiertos === lista.length };
}

const clave = (s) =>
  s.normalize('NFD').replace(/\p{M}/gu, '').toUpperCase().replace(/[^A-Z ]/g, ' ').replace(/\s+/g, ' ').trim();

const lugar = (nombre) =>
  clave(nombre.replace(/\s+-\s+.*$/, ''))
    .replace(/^SECRETARIA DE EDUCACION (Y CULTURA )?/, '')
    .replace(/^GOBERNACION /, 'DEPARTAMENTO ')
    .replace(/^(DEPARTAMENTO|DEPARTAMENTAL|MUNICIPIO|MUNICIPAL|DISTRITO ESPECIAL|DISTRITO TURISTICO Y CULTURAL|DISTRITAL|DISTRITO) /, '')
    .replace(/^(DE|DEL) /, '')
    .replace(/^SANTIAGO DE CALI$/, 'CALI')
    .replace(/^CARTAGENA DE INDIAS$/, 'CARTAGENA')
    .replace(/^BOGOTA D C$/, 'BOGOTA');

/** Nombre de la entidad en SIMO en 2022 → su `slug` en los datos de 2026, o null si no está. */
export function emparejarEntidad(nombre, entidades) {
  const esDepartamento = /DEPARTAMENT|GOBERNACION/.test(clave(nombre));
  const iguales = entidades.filter(
    (e) => lugar(e.entidad) === lugar(nombre) && (e.tipo_etc === 'departamento') === esDepartamento,
  );
  return iguales.length === 1 ? iguales[0].slug : null;
}

/** «…_No Rural» o «…_Rural», al final del nombre del proceso. */
export function zonaDe(proceso) {
  if (/no rural/i.test(proceso)) return 'no_rural';
  return /rural/i.test(proceso) ? 'rural' : null;
}

/** Bogotá, Bolívar, Norte de Santander y Cauca: «… – Grupo B_Rural». */
export function grupoDe(proceso) {
  return /grupo\s+([ABC])(?![a-z])/i.exec(proceso)?.[1].toUpperCase() ?? null;
}
