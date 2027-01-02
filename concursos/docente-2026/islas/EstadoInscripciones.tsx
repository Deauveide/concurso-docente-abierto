import { useEffect, useState } from 'preact/hooks';
import { estadoInscripcion, fechaColombia, type VentanaInscripcion } from '@motor/lib/fechas';
import { enlace } from '@motor/lib/rutas';
import { QUIEN_ABIERTA, QUIEN_RESERVA, textoFijo, textoInscripcion, URL_AVISOS_CNSC } from '../lib/inscripcion';

interface Props {
  abierta: VentanaInscripcion;
  reserva: VentanaInscripcion;
}

export default function EstadoInscripciones({ abierta, reserva }: Props) {
  // El HTML trae el texto fijo; lo que depende de «hoy» se calcula al montar, con la fecha de Colombia.
  const [hoy, setHoy] = useState<string | null>(null);
  useEffect(() => setHoy(fechaColombia(new Date())), []);
  const linea = (quien: string, v: VentanaInscripcion) =>
    hoy === null ? textoFijo(quien, v) : textoInscripcion(quien, estadoInscripcion(hoy, v));

  return (
    <section class="estado-inscripciones" aria-labelledby="inscripciones-titulo">
      <h2 id="inscripciones-titulo">Inscripciones</h2>
      <p>{linea(QUIEN_ABIERTA, abierta)}</p>
      <p>{linea(QUIEN_RESERVA, reserva)}</p>
      <p>
        <a href={URL_AVISOS_CNSC}>Avisos de la CNSC</a>
      </p>
      <ul class="enlaces-inscripcion">
        <li>
          <a href={enlace('/entidades/')}>Comparar entidades</a>
        </li>
        <li>
          <a href={`${enlace('/herramientas/antecedentes/')}#que-sube`}>Qué suma más puntaje</a>
        </li>
        <li>
          <a href={enlace('/entrenar/')}>Entrenar hoy</a>
        </li>
      </ul>
      <p>Los cursos y el certificado de idioma solo suman si los terminas antes del cierre.</p>
    </section>
  );
}
