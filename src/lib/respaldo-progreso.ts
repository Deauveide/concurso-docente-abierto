import { PAQUETE } from '@concurso/paquete';
import {
  limpiarDiagnosticos,
  limpiarIntentos,
  limpiarTarjetas,
  type AlmacenProgreso,
  type DatosProgreso,
} from './progreso';

/** El progreso en un archivo, para pasarlo a otro dispositivo sin cuentas ni servidor. */

const TIPO = 'respaldo-progreso';
const VERSION = 1;
/** Lo que se guarda en localStorage y vale la pena llevar: sin prefijo, porque es el mismo en todos los paquetes. */
const CLAVES_LOCALES = ['calculo-rapido:v1', 'perfil-antecedentes:v1', 'empleo-elegido:v1'];
const prefijo = () => PAQUETE.almacen.prefijoClaves;

export interface DatosRespaldo extends DatosProgreso {
  local: Record<string, string>;
}

export type LecturaRespaldo =
  | { ok: true; datos: DatosRespaldo }
  | { ok: false; motivo: 'no-es-respaldo' | 'otro-concurso' | 'version' };

/** JSON no tiene fechas: las de las tarjetas se guardan como `{ "$fecha": "…" }`. */
function sinFechas(valor: unknown): unknown {
  if (valor instanceof Date) return { $fecha: valor.toISOString() };
  if (Array.isArray(valor)) return valor.map(sinFechas);
  if (valor && typeof valor === 'object') {
    return Object.fromEntries(Object.entries(valor).map(([k, v]) => [k, sinFechas(v)]));
  }
  return valor;
}

function conFechas(_clave: string, valor: unknown): unknown {
  if (valor && typeof valor === 'object' && '$fecha' in valor) return new Date(String(valor.$fecha));
  return valor;
}

export function crearRespaldo(
  almacen: Pick<AlmacenProgreso, 'intentos' | 'tarjetas' | 'diagnosticos'>,
  local: Pick<Storage, 'getItem'> | null,
  ahora: Date
): string {
  const locales: Record<string, string> = {};
  for (const clave of CLAVES_LOCALES) {
    try {
      const valor = local?.getItem(`${prefijo()}:${clave}`);
      if (typeof valor === 'string') locales[clave] = valor;
    } catch {
      // Con localStorage bloqueado, el archivo lleva lo demás.
    }
  }
  return JSON.stringify(
    sinFechas({
      tipo: TIPO,
      version: VERSION,
      concurso: prefijo(),
      creado: ahora.toISOString(),
      intentos: almacen.intentos(),
      tarjetas: almacen.tarjetas(),
      diagnosticos: almacen.diagnosticos(),
      local: locales,
    })
  );
}

export function leerRespaldo(texto: string): LecturaRespaldo {
  let crudo: Record<string, unknown>;
  try {
    crudo = JSON.parse(texto, conFechas) as Record<string, unknown>;
  } catch {
    return { ok: false, motivo: 'no-es-respaldo' };
  }
  if (!crudo || crudo.tipo !== TIPO) return { ok: false, motivo: 'no-es-respaldo' };
  if (crudo.concurso !== prefijo()) return { ok: false, motivo: 'otro-concurso' };
  if (crudo.version !== VERSION) return { ok: false, motivo: 'version' };
  const local = Object.entries((crudo.local ?? {}) as Record<string, unknown>);
  return {
    ok: true,
    datos: {
      intentos: limpiarIntentos(crudo.intentos),
      tarjetas: limpiarTarjetas(crudo.tarjetas),
      diagnosticos: limpiarDiagnosticos(crudo.diagnosticos),
      local: Object.fromEntries(local.filter((e): e is [string, string] => typeof e[1] === 'string')),
    },
  };
}

/** Pone lo que falta en este navegador; lo que ya hay no se toca. Quien lee cada clave valida su contenido. */
export function restaurarLocal(
  almacen: Pick<Storage, 'getItem' | 'setItem'> | null,
  local: Readonly<Record<string, string>>
): void {
  for (const clave of CLAVES_LOCALES) {
    const valor = local[clave];
    if (!almacen || valor === undefined) continue;
    try {
      const completa = `${prefijo()}:${clave}`;
      if (almacen.getItem(completa) === null) almacen.setItem(completa, valor);
    } catch {
      // Sin almacenamiento, lo demás del archivo se carga igual.
    }
  }
}
