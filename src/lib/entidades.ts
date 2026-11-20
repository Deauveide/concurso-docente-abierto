export interface Entidad {
  slug: string;
  entidad: string;
  departamento: string;
  tipo_etc: 'departamento' | 'municipio' | 'distrito';
  vacantes: number;
  acuerdo_url: string;
}

export interface DatosOpec {
  consultado_en: string;
  fuente: string;
  cargo: string;
  modalidad: string;
  total_vacantes: number;
  entidades: Entidad[];
}

export interface FiltroEntidades {
  texto?: string;
  departamento?: string;
  tipo?: Entidad['tipo_etc'];
}

/** Minúsculas y sin tildes ni diéresis (NFD), para buscar "tulua" o "NARINO" y encontrar "Tuluá" y "Nariño". */
export function normalizarTexto(s: string): string {
  return s.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();
}

export function filtrarEntidades(lista: Entidad[], f: FiltroEntidades): Entidad[] {
  const texto = normalizarTexto(f.texto?.trim() ?? '');
  return lista.filter(
    (e) =>
      (texto === '' || normalizarTexto(e.entidad).includes(texto)) &&
      (!f.departamento || e.departamento === f.departamento) &&
      (!f.tipo || e.tipo_etc === f.tipo),
  );
}

const porNombre = (a: Entidad, b: Entidad) => a.entidad.localeCompare(b.entidad, 'es');

/** Devuelve una copia ordenada; con igual número de vacantes, desempata por nombre. */
export function ordenarEntidades(lista: Entidad[], por: 'vacantes' | 'nombre', dir: 'asc' | 'desc'): Entidad[] {
  const signo = dir === 'asc' ? 1 : -1;
  return [...lista].sort((a, b) =>
    por === 'nombre' ? signo * porNombre(a, b) : signo * (a.vacantes - b.vacantes) || porNombre(a, b),
  );
}

const miles = new Intl.NumberFormat('es-CO', { useGrouping: 'always' });

/** Entero con punto de miles (es-CO), también en números de 4 cifras: 1531 → "1.531". */
export function formatearEntero(n: number): string {
  return miles.format(n);
}

export function textoConteo(n: number, vacantes: number): string {
  const entidades = `${formatearEntero(n)} ${n === 1 ? 'entidad' : 'entidades'}`;
  return `${entidades} · ${formatearEntero(vacantes)} ${vacantes === 1 ? 'vacante' : 'vacantes'}`;
}
