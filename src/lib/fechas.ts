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

/** Una etapa de inscripciones. Las fechas `YYYY-MM-DD` van las dos o ninguna; sin ellas, el mes que anunció la CNSC. */
export interface VentanaInscripcion {
  inicio: string | null;
  cierre: string | null;
  /** `YYYY-MM`. */
  mesAnunciado: string | null;
  /** El día en que se leyó la fuente. */
  consultadoEn: string;
}

export type EstadoInscripcion =
  | { tipo: 'anunciada'; mes: string; consultadoEn: string }
  | { tipo: 'sin-cargar' }
  | { tipo: 'por-abrir'; dias: number; inicio: string }
  | { tipo: 'abierta'; dias: number; cierre: string }
  | { tipo: 'ultimo-dia' }
  | { tipo: 'cerrada'; cierre: string };

/** Verdadero si es un día del calendario escrito `YYYY-MM-DD`: el 30 de febrero no lo es. */
function esDia(iso: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(iso)) return false;
  const fecha = new Date(aUTC(iso));
  return fecha.toISOString().slice(0, 10) === iso;
}

/** Devuelve la ventana o lanza un error. Cada paquete la llama al cargarse: una fecha dañada rompe la compilación. */
export function validarVentana(v: VentanaInscripcion): VentanaInscripcion {
  const fallo = (campo: keyof VentanaInscripcion, motivo: string) =>
    new Error(`Ventana de inscripción: ${campo} ${motivo} (${JSON.stringify(v[campo])})`);
  if (!esDia(v.consultadoEn)) throw fallo('consultadoEn', 'no es una fecha AAAA-MM-DD');
  if (v.inicio !== null && !esDia(v.inicio)) throw fallo('inicio', 'no es una fecha AAAA-MM-DD');
  if (v.cierre !== null && !esDia(v.cierre)) throw fallo('cierre', 'no es una fecha AAAA-MM-DD');
  if (v.mesAnunciado !== null && !esDia(`${v.mesAnunciado}-01`)) throw fallo('mesAnunciado', 'no es un mes AAAA-MM');
  if (v.inicio === null && v.cierre !== null) throw fallo('inicio', 'falta: las fechas van las dos o ninguna');
  if (v.inicio !== null && v.cierre === null) throw fallo('cierre', 'falta: las fechas van las dos o ninguna');
  if (v.inicio !== null && v.cierre !== null && v.cierre < v.inicio) throw fallo('cierre', 'es anterior al inicio');
  if (v.inicio === null && v.mesAnunciado === null) throw fallo('mesAnunciado', 'falta: no hay fechas ni mes');
  return v;
}

export function estadoInscripcion(hoyISO: string, v: VentanaInscripcion): EstadoInscripcion {
  if (v.inicio === null || v.cierre === null) {
    const vigente = v.mesAnunciado !== null && hoyISO.slice(0, 7) <= v.mesAnunciado;
    return vigente
      ? { tipo: 'anunciada', mes: v.mesAnunciado!, consultadoEn: v.consultadoEn }
      : { tipo: 'sin-cargar' };
  }
  if (hoyISO < v.inicio) return { tipo: 'por-abrir', dias: diasEntre(hoyISO, v.inicio), inicio: v.inicio };
  if (hoyISO > v.cierre) return { tipo: 'cerrada', cierre: v.cierre };
  const dias = diasEntre(hoyISO, v.cierre);
  return dias === 0 ? { tipo: 'ultimo-dia' } : { tipo: 'abierta', dias, cierre: v.cierre };
}
