import type { JSX } from 'preact';
import type { LeccionPublica } from '../../lib/banco';
import { enlace } from '../../lib/rutas';

/** «Aprende este tema: …», hacia la lección. Sin lección no pinta nada. */
export function EnlaceLeccion({ leccion }: { leccion: LeccionPublica | null | undefined }): JSX.Element | null {
  if (!leccion) return null;
  return (
    <p class="enlace-leccion">
      <a href={enlace(`/${leccion.id}/`)}>Aprende este tema: {leccion.titulo}</a>
    </p>
  );
}
