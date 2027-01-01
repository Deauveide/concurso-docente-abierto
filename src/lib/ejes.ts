import { EJES_REFERENCIA } from '@concurso/entrenamiento';
import type { ComponentePractica } from './esquemas';

/** El nombre visible de un eje, o su id si el paquete no lo declara. */
export function nombreEje(componente: ComponentePractica, eje: string): string {
  return EJES_REFERENCIA.porComponente[componente]?.find((e) => e.id === eje)?.nombre ?? eje;
}
