import { z } from 'astro/zod';
import { PAQUETE } from '@concurso/paquete';
import type { ModoPrueba } from './prueba';
import { claveCronometroOculto } from './tiempo';
import { claveCalculo } from './clave-calculo';
import { borrarRondas } from './ronda-guardada';

/** Prueba en curso guardada en localStorage para sobrevivir a una recarga. */
export interface SesionPrueba {
  modo: ModoPrueba;
  id: string;
  semilla: number;
  inicio: number; /* ms */
  minutos: number | null;
  preguntas: string[];
  respuestas: Record<string, string>;
  actual: number;
  /** ms acumulados por pregunta; las sesiones guardadas antes de esta entrega no lo traen. */
  tiempos?: Record<string, number>;
}

const esquemaSesion = z.object({
  modo: z.enum(['diagnostico', 'simulacro', 'cuestionario']),
  id: z.string().min(1),
  semilla: z.number().int(),
  inicio: z.number(),
  minutos: z.number().positive().nullable(),
  preguntas: z.array(z.string().min(1)),
  respuestas: z.record(z.string(), z.string().min(1)),
  actual: z.number().int(),
  tiempos: z.record(z.string(), z.number().nonnegative()).optional(),
});

export function claveSesion(modo: ModoPrueba): string {
  return `${PAQUETE.almacen.prefijoClaves}:sesion-${modo}:v1`;
}

/**
 * Lee la sesión guardada del modo. Quita las preguntas que ya no están en el banco, con sus respuestas.
 * Devuelve null si no hay sesión, si quedó sin preguntas, si está dañada o si el almacén está bloqueado.
 */
export function cargarSesion(
  almacen: Pick<Storage, 'getItem'>,
  modo: ModoPrueba,
  idsVigentes: ReadonlySet<string>
): SesionPrueba | null {
  try {
    const crudo = almacen.getItem(claveSesion(modo));
    if (crudo === null) return null;
    const res = esquemaSesion.safeParse(JSON.parse(crudo));
    if (!res.success || res.data.modo !== modo) return null;
    const s = res.data;

    const preguntas = s.preguntas.filter((id) => idsVigentes.has(id));
    if (preguntas.length === 0) return null;
    const respuestas: Record<string, string> = {};
    for (const id of preguntas) {
      if (s.respuestas[id] !== undefined) respuestas[id] = s.respuestas[id];
    }
    // Si la pregunta actual sigue en el banco se vuelve a ella; si no, se acota el índice.
    const idActual = s.preguntas[s.actual];
    const indice = idActual !== undefined ? preguntas.indexOf(idActual) : -1;
    const actual = indice >= 0 ? indice : Math.min(Math.max(s.actual, 0), preguntas.length - 1);

    const salida: SesionPrueba = { ...s, preguntas, respuestas, actual };
    if (s.tiempos) {
      const tiempos: Record<string, number> = {};
      for (const id of preguntas) {
        if (s.tiempos[id] !== undefined) tiempos[id] = s.tiempos[id];
      }
      salida.tiempos = tiempos;
    }
    return salida;
  } catch {
    return null;
  }
}

/** Guarda la sesión. Si el almacén está bloqueado o lleno, la prueba sigue sin poder reanudarse. */
export function guardarSesion(almacen: Pick<Storage, 'setItem'>, sesion: SesionPrueba): void {
  try {
    almacen.setItem(claveSesion(sesion.modo), JSON.stringify(sesion));
  } catch {
    // Sin almacenamiento la prueba funciona; solo no sobrevive a una recarga.
  }
}

export function borrarSesion(almacen: Pick<Storage, 'removeItem'>, modo: ModoPrueba): void {
  try {
    almacen.removeItem(claveSesion(modo));
  } catch {
    // Nada que borrar si el almacén está bloqueado.
  }
}

const MODOS_PRUEBA: readonly ModoPrueba[] = ['diagnostico', 'simulacro', 'cuestionario'];

/**
 * Borra las pruebas en curso de todos los modos, las rondas a medias, la preferencia del cronómetro y el
 * progreso del cálculo rápido.
 * No lanza si el almacén está bloqueado.
 */
export function borrarSesiones(almacen: Pick<Storage, 'removeItem'>): void {
  for (const modo of MODOS_PRUEBA) borrarSesion(almacen, modo);
  borrarRondas(almacen);
  try {
    almacen.removeItem(claveCronometroOculto());
    almacen.removeItem(claveCalculo(PAQUETE.almacen.prefijoClaves));
  } catch {
    // Nada que borrar si el almacén está bloqueado.
  }
}
