import type { ElaboradoCon } from './esquemas';
import { formatearFecha } from './fechas';

export const TITULO_AVISO_BORRADOR = 'Borrador sin verificar:';
export const CUERPO_AVISO_BORRADOR =
  'este contenido aún no se ha contrastado con sus fuentes. Úsalo con cautela.';

export function textoProcedencia(
  elaborado_con: ElaboradoCon,
  verificado_en: Date | string | null | undefined
): string {
  const quien = {
    ia: 'IA',
    humano: 'una persona',
    mixto: 'IA y una persona',
  }[elaborado_con];

  if (!verificado_en) {
    return `Elaborado con: ${quien} · Sin verificar`;
  }

  const d = typeof verificado_en === 'string' ? new Date(verificado_en) : verificado_en;
  const fechaStr = formatearFecha(d);

  return `Elaborado con: ${quien} · Verificado contra la fuente el ${fechaStr}`;
}
