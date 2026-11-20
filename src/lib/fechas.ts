const formato = new Intl.DateTimeFormat('es-CO', { dateStyle: 'long', timeZone: 'UTC' });

/** Las fechas `YYYY-MM-DD` llegan como medianoche UTC; se formatean en UTC para no correrlas un día. */
export function formatearFecha(fecha: Date): string {
  return formato.format(fecha);
}

const formatoColombia = new Intl.DateTimeFormat('en-CA', {
  timeZone: 'America/Bogota',
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
});

/** Fecha `YYYY-MM-DD` en hora de Colombia: de noche, la fecha UTC ya es la del día siguiente. */
export function fechaColombia(ahora: Date): string {
  return formatoColombia.format(ahora);
}

function aUTC(iso: string): number {
  const [anio, mes, dia] = iso.split('-').map(Number);
  return Date.UTC(anio, mes - 1, dia);
}

/** Días de calendario entre dos fechas `YYYY-MM-DD` (negativo si `hasta` es anterior). */
export function diasEntre(desdeISO: string, hastaISO: string): number {
  return Math.round((aUTC(hastaISO) - aUTC(desdeISO)) / 86_400_000);
}

export type EstadoCierre =
  | { tipo: 'sin-fecha' }
  | { tipo: 'abierto'; dias: number }
  | { tipo: 'hoy' }
  | { tipo: 'cerrado' };

export function estadoCierre(hoyISO: string, cierreISO: string | null): EstadoCierre {
  if (cierreISO === null) return { tipo: 'sin-fecha' };
  const dias = diasEntre(hoyISO, cierreISO);
  if (dias > 0) return { tipo: 'abierto', dias };
  if (dias === 0) return { tipo: 'hoy' };
  return { tipo: 'cerrado' };
}
