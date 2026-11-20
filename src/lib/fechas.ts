const formato = new Intl.DateTimeFormat('es-CO', { dateStyle: 'long', timeZone: 'UTC' });

/** Las fechas `YYYY-MM-DD` llegan como medianoche UTC; se formatean en UTC para no correrlas un día. */
export function formatearFecha(fecha: Date): string {
  return formato.format(fecha);
}
