import { enlace } from '@motor/lib/rutas';
import type { DetallePublicado, DondeEstan } from './opec';

// Cada archivo se pide una vez por visita. Los sirve el precaché, así que abren sin conexión.
const pedidos = new Map<string, Promise<unknown>>();

function pedirJson<T>(ruta: string): Promise<T> {
  let pedido = pedidos.get(ruta) as Promise<T> | undefined;
  if (!pedido) {
    pedido = fetch(enlace(ruta)).then((r) => {
      if (!r.ok) throw new Error(`HTTP ${r.status}`);
      return r.json() as Promise<T>;
    });
    pedido.catch(() => pedidos.delete(ruta));
    pedidos.set(ruta, pedido);
  }
  return pedido;
}

/** El detalle de todos los empleos de una corporación (su slug, como `cvc`), con la OPEC como clave. */
export const pedirDetalles = (slug: string): Promise<Record<string, DetallePublicado>> =>
  pedirJson(`/empleos/detalle/${slug}.json`);

/**
 * Un empleo por su OPEC, sin bajar el índice del buscador. `empleo` es null si no está en los datos del sitio;
 * si un archivo no carga, la promesa se rechaza.
 */
export async function pedirEmpleo(opec: number): Promise<{ consultadoEn: string; empleo: DetallePublicado | null }> {
  const donde = await pedirJson<DondeEstan>('/empleos/donde.json');
  const slug = Object.keys(donde.corporaciones).find((s) => donde.corporaciones[s].includes(opec));
  return { consultadoEn: donde.consultado_en, empleo: slug ? ((await pedirDetalles(slug))[opec] ?? null) : null };
}
