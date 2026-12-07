import { z } from 'astro/zod';
import { PAQUETE } from '../paquete';
import type { FiltroEmpleos } from './buscador';

/** La búsqueda del buscador de empleos, guardada solo en el navegador. Lleva el prefijo del paquete. */
export const CLAVE_BUSQUEDA = `${PAQUETE.almacen.prefijoClaves}:busqueda:v1`;

/** El NBC elegido (su clave) y los filtros. */
export interface BusquedaGuardada {
  nbc: string | null;
  filtro: FiltroEmpleos;
}

const esquemaBusqueda = z.object({
  nbc: z.string().min(1).nullable(),
  filtro: z.object({
    nivel: z.string().min(1).nullable(),
    corporacion: z.string().min(1).nullable(),
    departamento: z.string().min(1).nullable(),
    vacantesMin: z.int().nonnegative(),
  }),
});

function busquedaVacia(): BusquedaGuardada {
  return { nbc: null, filtro: { nivel: null, corporacion: null, departamento: null, vacantesMin: 0 } };
}

/**
 * El `localStorage` del navegador, o `null` si leerlo lanza (cookies bloqueadas, algunos modos privados): sin
 * almacenamiento el buscador funciona igual y solo no recuerda la búsqueda.
 */
export function almacenLocal(): Storage | null {
  try {
    return localStorage;
  } catch {
    return null;
  }
}

/** Lee la búsqueda guardada. Si falta, está dañada, tiene otra forma o el almacén está bloqueado, devuelve una vacía nueva. */
export function cargarBusqueda(almacen: Pick<Storage, 'getItem'>): BusquedaGuardada {
  try {
    const crudo = almacen.getItem(CLAVE_BUSQUEDA);
    if (crudo === null) return busquedaVacia();
    const resultado = esquemaBusqueda.safeParse(JSON.parse(crudo));
    return resultado.success ? resultado.data : busquedaVacia();
  } catch {
    return busquedaVacia();
  }
}

/** Guarda la búsqueda. Si el almacén está bloqueado o lleno, no hace nada. */
export function guardarBusqueda(almacen: Pick<Storage, 'setItem'>, b: BusquedaGuardada): void {
  try {
    almacen.setItem(CLAVE_BUSQUEDA, JSON.stringify(b));
  } catch {
    // Sin almacenamiento el buscador sigue funcionando; solo no recuerda la búsqueda.
  }
}
