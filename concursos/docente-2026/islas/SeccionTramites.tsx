import { useState } from 'preact/hooks';
import type { JSX } from 'preact';
import { formatearNumero } from '@motor/lib/numeros';
import { enlace } from '@motor/lib/rutas';
import { rangoAntecedentes } from '../lib/antecedentes';
import { CLAVE_PERFIL, cargarPerfil } from '../lib/perfil-almacen';

function leerRangoAntecedentes(): { minimo: number; maximo: number } | null {
  try {
    if (window.localStorage.getItem(CLAVE_PERFIL) === null) return null;
    const { minimo, maximo } = rangoAntecedentes(cargarPerfil(window.localStorage));
    return { minimo: minimo.total, maximo: maximo.total };
  } catch {
    return null;
  }
}

/**
 * Sección "Trámites" de Mi ruta, propia del paquete docente: enlaces a la ruta, al comparador
 * y a la calculadora, y el rango de antecedentes que guardó la calculadora en este navegador.
 * `MiRuta` la pinta solo en el navegador, después de cargar el progreso.
 */
export function SeccionTramites(): JSX.Element | null {
  const [rango] = useState(leerRangoAntecedentes);

  return (
    <section aria-labelledby="mr-tramites">
      <h2 id="mr-tramites">Trámites</h2>
      <ul>
        <li>
          <a href={enlace('/ruta/')}>La ruta del concurso</a>
        </li>
        <li>
          <a href={enlace('/entidades/')}>Comparador de entidades</a>
        </li>
        <li>
          <a href={enlace('/herramientas/antecedentes/')}>Calculadora de antecedentes</a>
        </li>
      </ul>
      {rango && (
        <p>
          Antecedentes: entre {formatearNumero(rango.minimo)} y{' '}
          {formatearNumero(rango.maximo)} de 100 según tu calculadora.
        </p>
      )}
    </section>
  );
}
