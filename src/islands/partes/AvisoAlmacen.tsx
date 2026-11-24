import type { JSX } from 'preact';
import { TEXTO_SIN_PERSISTENCIA } from '../../lib/progreso';

export function AvisoAlmacen(props: { persistente: boolean }): JSX.Element | null {
  if (props.persistente) return null;
  return (
    <p role="status" class="aviso-almacen">
      {TEXTO_SIN_PERSISTENCIA}
    </p>
  );
}
