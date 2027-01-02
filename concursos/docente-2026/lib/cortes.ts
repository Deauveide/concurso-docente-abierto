// Solo tipos del esquema: así zod no llega a la isla del comparador.
import type { CorteEntidad, Zona2022 } from './cortes-esquema';

const formato = new Intl.NumberFormat('es-CO', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

/** El último puntaje que alcanzó en esa zona, o por qué no hay número. */
export function textoZona(z: Zona2022): string {
  if (z.estado === 'no-ofrecio') return 'No ofreció este empleo en 2022';
  if (z.estado === 'sin-lista') return 'Sin lista en 2022';
  const cortes = z.listas.map((l) => l.corte);
  const menor = formato.format(Math.min(...cortes));
  if (z.listas.every((l) => l.alcanzo_toda)) return `Alcanzó toda la lista, desde ${menor}`;
  if (z.listas.length === 1) return menor;
  return `de ${menor} a ${formato.format(Math.max(...cortes))} (${z.listas.length} listas)`;
}

export function vacantesZona(z: Zona2022): number {
  if (z.estado === 'no-ofrecio') return 0;
  return z.estado === 'sin-lista' ? z.vacantes : z.listas.reduce((s, l) => s + l.vacantes, 0);
}

/** Vacantes de las dos zonas en 2022, o null si la entidad no ofreció el empleo. */
export function vacantes2022(c: CorteEntidad): number | null {
  if (c.no_rural.estado === 'no-ofrecio' && c.rural.estado === 'no-ofrecio') return null;
  return vacantesZona(c.no_rural) + vacantesZona(c.rural);
}

/** Lo que necesita el comparador de cada entidad: textos listos, para no mandar las listas al navegador. */
export interface Resumen2022 {
  vacantes: number;
  /** Null si la entidad no ofreció el empleo en ninguna zona. */
  zonas: { no_rural: string; rural: string } | null;
}

export function resumen2022(c: CorteEntidad): Resumen2022 {
  const vacantes = vacantes2022(c);
  if (vacantes === null) return { vacantes: 0, zonas: null };
  return { vacantes, zonas: { no_rural: textoZona(c.no_rural), rural: textoZona(c.rural) } };
}
