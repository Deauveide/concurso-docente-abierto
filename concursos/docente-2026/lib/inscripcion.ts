import { formatearFecha, type EstadoInscripcion, type VentanaInscripcion } from '@motor/lib/fechas';

export const QUIEN_ABIERTA = 'Abierta a todos';
export const QUIEN_RESERVA = 'Con reserva para personas con discapacidad';

/** La página de avisos del concurso: la misma de la fuente `cnsc-avisos-docentes-2026`. */
export const URL_AVISOS_CNSC =
  'https://www.cnsc.gov.co/convocatorias/docentes-y-directivos-docentes-2026?field_tipo_de_contenido_convocat_target_id=64';

const fecha = (iso: string) => formatearFecha(new Date(iso));
const mes = (anioMes: string) => fecha(`${anioMes}-01`).replace(/^1 de /, '');
const cuando = (dias: number) => (dias === 1 ? 'mañana' : `en ${dias} días`);

function frase(e: EstadoInscripcion): string {
  switch (e.tipo) {
    case 'anunciada':
      return `en ${mes(e.mes)}. La CNSC aún no publica los días (consulta del ${fecha(e.consultadoEn)}).`;
    case 'sin-cargar':
      return 'este sitio no tiene cargadas las fechas. Míralas en la CNSC.';
    case 'por-abrir':
      return `abre ${cuando(e.dias)}, el ${fecha(e.inicio)}.`;
    case 'abierta':
      return `cierra ${cuando(e.dias)}, el ${fecha(e.cierre)}.`;
    case 'ultimo-dia':
      return 'hoy es el último día para inscribirse.';
    case 'cerrada':
      return `cerró el ${fecha(e.cierre)}.`;
  }
}

export function textoInscripcion(quien: string, e: EstadoInscripcion): string {
  return `${quien}: ${frase(e)}`;
}

/** Lo que sale en el HTML, sin saber qué día es: con fechas, el intervalo, que sigue siendo cierto después del cierre. */
export function textoFijo(quien: string, v: VentanaInscripcion): string {
  if (v.inicio !== null && v.cierre !== null) return `${quien}: del ${fecha(v.inicio)} al ${fecha(v.cierre)}.`;
  if (v.mesAnunciado === null) return textoInscripcion(quien, { tipo: 'sin-cargar' });
  return textoInscripcion(quien, { tipo: 'anunciada', mes: v.mesAnunciado, consultadoEn: v.consultadoEn });
}
