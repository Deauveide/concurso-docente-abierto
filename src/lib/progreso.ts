import { z } from 'astro/zod';
import { clear, createStore, get, update } from 'idb-keyval';
import { PAQUETE } from '@concurso/paquete';
import { COMPONENTES_PRACTICA, type ComponentePractica } from './esquemas';

export const MODOS = ['practica', 'diagnostico', 'simulacro', 'cuestionario'] as const;
export type ModoIntento = (typeof MODOS)[number];

export interface Intento {
  preguntaId: string;
  componente: ComponentePractica;
  opcion: string;
  correcta: boolean;
  fecha: string; /* YYYY-MM-DD de fechaColombia */
  instante: number; /* ms */
  modo: ModoIntento;
  sesion?: string;
  /** Cuánto tardó la respuesta, en ms. Solo se guarda si `duracionValida`; los intentos viejos no lo traen. */
  duracionMs?: number;
}

export interface EstadoGuardado {
  dueAt: Date;
  [campo: string]: unknown;
}

/**
 * Resultado por componente de un diagnóstico terminado, tal como lo muestra la pantalla de resultado:
 * las preguntas sin responder cuentan en `total` (revisión de residuales, R1).
 */
export interface ResultadoDiagnostico {
  sesion: string;
  fecha: string; /* YYYY-MM-DD de fechaColombia */
  instante: number; /* ms */
  porComponente: { componente: ComponentePractica; correctas: number; total: number }[];
}

export interface RegistroTarjeta {
  estado: EstadoGuardado;
  primerRepaso: string; // YYYY-MM-DD
}

export const CLAVES_PROGRESO = {
  intentos: 'intentos:v1',
  tarjetas: 'tarjetas:v1',
  diagnosticos: 'diagnosticos:v1',
} as const;

export interface RespaldoProgreso {
  leer(clave: string): Promise<unknown>;
  actualizar(clave: string, cambio: (anterior: unknown) => unknown): Promise<void>;
  borrar(): Promise<void>;
}

/** Nombre del almacén IndexedDB del paquete activo; el docente conserva `cd-progreso`. */
export const NOMBRE_BD_PROGRESO = PAQUETE.almacen.progreso;

export function respaldoIndexedDB(nombreBd: string = NOMBRE_BD_PROGRESO): RespaldoProgreso {
  const store = createStore(nombreBd, 'datos');
  return {
    async leer(clave: string): Promise<unknown> {
      return get(clave, store);
    },
    async actualizar(clave: string, cambio: (anterior: unknown) => unknown): Promise<void> {
      await update(clave, cambio, store);
    },
    async borrar(): Promise<void> {
      await clear(store);
    },
  };
}

export function respaldoMemoria(): RespaldoProgreso {
  const memoria = new Map<string, unknown>();
  return {
    async leer(clave: string): Promise<unknown> {
      return memoria.get(clave);
    },
    async actualizar(clave: string, cambio: (anterior: unknown) => unknown): Promise<void> {
      const actual = memoria.get(clave);
      memoria.set(clave, cambio(actual));
    },
    async borrar(): Promise<void> {
      memoria.clear();
    },
  };
}

const esquemaIntento = z.object({
  preguntaId: z.string().min(1),
  componente: z.enum(COMPONENTES_PRACTICA),
  opcion: z.string().min(1),
  correcta: z.boolean(),
  fecha: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  instante: z.number().int(),
  modo: z.enum(MODOS),
  sesion: z.string().optional(),
  duracionMs: z.number().int().nonnegative().optional(),
});

const esquemaEstadoTarjeta = z.looseObject({
  dueAt: z.date(),
});

const esquemaRegistroTarjeta = z.object({
  estado: esquemaEstadoTarjeta,
  primerRepaso: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
});

const esquemaResultadoDiagnostico = z.object({
  sesion: z.string().min(1),
  fecha: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  instante: z.number().int(),
  porComponente: z.array(
    z
      .object({
        componente: z.enum(COMPONENTES_PRACTICA),
        correctas: z.number().int().min(0),
        total: z.number().int().min(1),
      })
      .refine((f) => f.correctas <= f.total)
  ),
});

export function limpiarDiagnosticos(crudo: unknown): ResultadoDiagnostico[] {
  if (!Array.isArray(crudo)) return [];
  const validos: ResultadoDiagnostico[] = [];
  for (const item of crudo) {
    const res = esquemaResultadoDiagnostico.safeParse(item);
    if (res.success) validos.push(res.data as ResultadoDiagnostico);
  }
  return validos;
}

export function limpiarIntentos(crudo: unknown): Intento[] {
  if (!Array.isArray(crudo)) return [];
  const validos: Intento[] = [];
  for (const item of crudo) {
    const res = esquemaIntento.safeParse(item);
    if (res.success) {
      validos.push(res.data as Intento);
    }
  }
  return validos;
}

export function limpiarTarjetas(crudo: unknown): Record<string, RegistroTarjeta> {
  if (!crudo || typeof crudo !== 'object' || Array.isArray(crudo)) return {};
  const validos: Record<string, RegistroTarjeta> = {};
  for (const [k, v] of Object.entries(crudo)) {
    const res = esquemaRegistroTarjeta.safeParse(v);
    if (res.success) {
      validos[k] = res.data as RegistroTarjeta;
    }
  }
  return validos;
}

export interface DatosProgreso {
  intentos: readonly Intento[];
  tarjetas: Readonly<Record<string, RegistroTarjeta>>;
  diagnosticos: readonly ResultadoDiagnostico[];
}

/** Une sin repetir y en orden de tiempo. */
function unir<T extends { instante: number }>(a: readonly T[], b: readonly T[], clave: (x: T) => string): T[] {
  const porClave = new Map([...b, ...a].map((x) => [clave(x), x]));
  return [...porClave.values()].sort((x, y) => x.instante - y.instante);
}

const claveIntento = (i: Intento) => [i.preguntaId, i.instante, i.modo, i.sesion ?? ''].join('|');

/** El momento del último repaso: la fecha más reciente del estado, sin contar cuándo vence. */
function ultimoRepaso({ estado }: RegistroTarjeta): number {
  const fechas = Object.entries(estado).flatMap(([k, v]) => (k !== 'dueAt' && v instanceof Date ? [v.getTime()] : []));
  return Math.max(0, ...fechas);
}

function unirTarjetas(
  a: Readonly<Record<string, RegistroTarjeta>>,
  b: Readonly<Record<string, RegistroTarjeta>>
): Record<string, RegistroTarjeta> {
  const unidas = { ...a };
  for (const [id, r] of Object.entries(b)) {
    const actual = unidas[id];
    if (!actual || ultimoRepaso(r) > ultimoRepaso(actual)) unidas[id] = r;
  }
  return unidas;
}

export interface AlmacenProgreso {
  readonly persistente: boolean;
  intentos(): readonly Intento[];
  tarjetas(): Readonly<Record<string, RegistroTarjeta>>;
  diagnosticos(): readonly ResultadoDiagnostico[];
  registrarIntentos(nuevos: readonly Intento[]): Promise<void>;
  registrarDiagnostico(resultado: ResultadoDiagnostico): Promise<void>;
  guardarTarjeta(id: string, registro: RegistroTarjeta): Promise<void>;
  /** Une el progreso de un respaldo con el de este dispositivo, sin duplicar ni borrar nada. */
  combinar(otro: DatosProgreso): Promise<void>;
  borrarTodo(): Promise<void>;
}

function conTimeout<T>(promesa: Promise<T>, ms: number): Promise<T> {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error('Timeout de almacenamiento')), ms);
    promesa
      .then((val) => {
        clearTimeout(timer);
        resolve(val);
      })
      .catch((err) => {
        clearTimeout(timer);
        reject(err);
      });
  });
}

export async function abrirProgreso(opciones?: {
  respaldo?: () => RespaldoProgreso;
  esperaMs?: number;
}): Promise<AlmacenProgreso> {
  let persistente = true;
  let respaldo: RespaldoProgreso;
  // El almacén real, aunque la sesión haya pasado a memoria: "Borrar mi progreso" también lo vacía.
  let original: RespaldoProgreso | null = null;
  let intentosMemoria: Intento[] = [];
  let tarjetasMemoria: Record<string, RegistroTarjeta> = {};
  let diagnosticosMemoria: ResultadoDiagnostico[] = [];
  const creador = opciones?.respaldo ?? (() => respaldoIndexedDB());
  const espera = opciones?.esperaMs ?? 3000;

  try {
    respaldo = creador();
    original = respaldo;
    const [crudoIntentos, crudoTarjetas, crudoDiagnosticos] = await conTimeout(
      Promise.all([
        respaldo.leer(CLAVES_PROGRESO.intentos),
        respaldo.leer(CLAVES_PROGRESO.tarjetas),
        respaldo.leer(CLAVES_PROGRESO.diagnosticos),
      ]),
      espera
    );
    intentosMemoria = limpiarIntentos(crudoIntentos);
    tarjetasMemoria = limpiarTarjetas(crudoTarjetas);
    diagnosticosMemoria = limpiarDiagnosticos(crudoDiagnosticos);
  } catch {
    persistente = false;
    respaldo = respaldoMemoria();
  }

  return {
    get persistente() {
      return persistente;
    },
    intentos() {
      return intentosMemoria;
    },
    tarjetas() {
      return tarjetasMemoria;
    },
    diagnosticos() {
      return diagnosticosMemoria;
    },
    async registrarIntentos(nuevos: readonly Intento[]): Promise<void> {
      intentosMemoria = [...intentosMemoria, ...nuevos];
      if (persistente) {
        try {
          await respaldo.actualizar(CLAVES_PROGRESO.intentos, (anterior) => [
            ...limpiarIntentos(anterior),
            ...nuevos,
          ]);
        } catch {
          persistente = false;
          respaldo = respaldoMemoria();
        }
      }
    },
    async registrarDiagnostico(resultado: ResultadoDiagnostico): Promise<void> {
      diagnosticosMemoria = [...diagnosticosMemoria, resultado];
      if (persistente) {
        try {
          await respaldo.actualizar(CLAVES_PROGRESO.diagnosticos, (anterior) => [
            ...limpiarDiagnosticos(anterior),
            resultado,
          ]);
        } catch {
          persistente = false;
          respaldo = respaldoMemoria();
        }
      }
    },
    async guardarTarjeta(id: string, registro: RegistroTarjeta): Promise<void> {
      tarjetasMemoria = { ...tarjetasMemoria, [id]: registro };
      if (persistente) {
        try {
          await respaldo.actualizar(CLAVES_PROGRESO.tarjetas, (anterior) => ({
            ...limpiarTarjetas(anterior),
            [id]: registro,
          }));
        } catch {
          persistente = false;
          respaldo = respaldoMemoria();
        }
      }
    },
    async combinar(otro: DatosProgreso): Promise<void> {
      const unirIntentos = (x: readonly Intento[]) => unir(x, otro.intentos, claveIntento);
      const unirDiagnosticos = (x: readonly ResultadoDiagnostico[]) => unir(x, otro.diagnosticos, (d) => d.sesion);
      intentosMemoria = unirIntentos(intentosMemoria);
      tarjetasMemoria = unirTarjetas(tarjetasMemoria, otro.tarjetas);
      diagnosticosMemoria = unirDiagnosticos(diagnosticosMemoria);
      if (persistente) {
        try {
          await respaldo.actualizar(CLAVES_PROGRESO.intentos, (x) => unirIntentos(limpiarIntentos(x)));
          await respaldo.actualizar(CLAVES_PROGRESO.tarjetas, (x) => unirTarjetas(limpiarTarjetas(x), otro.tarjetas));
          await respaldo.actualizar(CLAVES_PROGRESO.diagnosticos, (x) => unirDiagnosticos(limpiarDiagnosticos(x)));
        } catch {
          persistente = false;
          respaldo = respaldoMemoria();
        }
      }
    },
    async borrarTodo(): Promise<void> {
      intentosMemoria = [];
      tarjetasMemoria = {};
      diagnosticosMemoria = [];
      if (persistente) {
        try {
          await respaldo.borrar();
        } catch {
          persistente = false;
          respaldo = respaldoMemoria();
        }
        return;
      }
      // La sesión empezó o siguió en memoria (lectura colgada o fallida): igual se intenta vaciar el
      // almacén real, para que lo borrado no reaparezca al recargar. Nunca lanza ni espera de más.
      await respaldo.borrar();
      try {
        await conTimeout((original ?? creador()).borrar(), espera);
      } catch {
        // Sin acceso al almacén: queda vacío lo que está en memoria.
      }
    },
  };
}

let instanciaGlobal: Promise<AlmacenProgreso> | null = null;
export function obtenerProgreso(): Promise<AlmacenProgreso> {
  if (!instanciaGlobal) {
    instanciaGlobal = abrirProgreso();
  }
  return instanciaGlobal;
}

export const TEXTO_SIN_PERSISTENCIA =
  'Este navegador no deja guardar tu progreso: lo que hagas se perderá al cerrar o recargar la página. Puede pasar en modo privado o si el almacenamiento está lleno o bloqueado.';
