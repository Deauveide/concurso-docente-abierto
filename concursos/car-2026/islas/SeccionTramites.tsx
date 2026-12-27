import type { JSX } from 'preact';
import { enlace } from '@motor/lib/rutas';

/** Los trámites y las herramientas del concurso, al final de Mi ruta. */
export function SeccionTramites(): JSX.Element {
  return (
    <section aria-labelledby="mr-tramites">
      <h2 id="mr-tramites">El concurso</h2>
      <ul>
        <li>
          <a href={enlace('/empleos/')}>Busca el empleo que pide tu título</a> y lee sus funciones: son la mejor pista de
          la prueba funcional.
        </li>
        <li>
          <a href={enlace('/ruta/pruebas/')}>Las pruebas</a>: cuáles son, cuánto pesan y cuál elimina.
        </li>
        <li>
          <a href={enlace('/herramientas/antecedentes/')}>Calcula tus puntos de antecedentes</a>.
        </li>
      </ul>
    </section>
  );
}
