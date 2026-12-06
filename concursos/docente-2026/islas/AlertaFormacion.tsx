import { useEffect, useState } from 'preact/hooks';
import { fechaColombia, estadoCierre } from '@motor/lib/fechas';
import { textoCierre, TEXTO_FECHA_CORTE, TEXTO_REGLA_FORMACION } from '../lib/alerta';

interface Props {
  cierreISO: string | null;
}

export default function AlertaFormacion({ cierreISO }: Props) {
  // Sin fecha el texto no depende de "hoy", así que sale ya en el HTML estático.
  const [linea, setLinea] = useState<string>(
    cierreISO === null ? textoCierre({ tipo: 'sin-fecha' }) : '',
  );

  useEffect(() => {
    setLinea(textoCierre(estadoCierre(fechaColombia(new Date()), cierreISO)));
  }, [cierreISO]);

  return (
    <section class="alerta-formacion" aria-labelledby="alerta-formacion-titulo">
      <h2 id="alerta-formacion-titulo">Formación continua e inscripciones</h2>
      <p role="status">{linea}</p>
      <p>{TEXTO_REGLA_FORMACION}</p>
      <p>{TEXTO_FECHA_CORTE}</p>
    </section>
  );
}
