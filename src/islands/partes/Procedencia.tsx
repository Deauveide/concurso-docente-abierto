import type { JSX } from 'preact';
import { PAQUETE } from '@concurso/paquete';
import { urlAporte } from '../../lib/aportes';
import type { CasoPublico, PreguntaPublica, ProcedenciaPublica } from '../../lib/banco';
import {
  TITULO_AVISO_BORRADOR,
  CUERPO_AVISO_BORRADOR,
  textoProcedencia,
} from '../../lib/procedencia';

export function ProcedenciaPieza(props: {
  procedencia: ProcedenciaPublica;
}): JSX.Element {
  const { procedencia } = props;
  return (
    <div class="procedencia-bloque">
      {procedencia.estado === 'borrador' && (
        <aside role="note" aria-label="Aviso de borrador" class="aviso-borrador">
          <strong>{TITULO_AVISO_BORRADOR}</strong> {CUERPO_AVISO_BORRADOR}
        </aside>
      )}
      <p class="procedencia">
        {textoProcedencia(procedencia.elaborado_con, procedencia.verificado_en)}
      </p>
    </div>
  );
}

/** La procedencia de la pregunta y la de su caso, o una sola si son la misma. */
export function ProcedenciaDePregunta(props: { pregunta: PreguntaPublica; caso: CasoPublico | null }): JSX.Element {
  const a = props.pregunta.procedencia;
  const b = props.caso?.procedencia;
  const distinta =
    b && (a.estado !== b.estado || a.elaborado_con !== b.elaborado_con || a.verificado_en !== b.verificado_en);
  return (
    <>
      <ProcedenciaPieza procedencia={a} />
      {distinta && <ProcedenciaPieza procedencia={b} />}
    </>
  );
}

export function EnlaceAporte(props: {
  id: string;
  titulo: string;
  url: string;
}): JSX.Element {
  const href = urlAporte(PAQUETE.json.sitio.repo, props);

  return (
    <a
      class="boton-aporte"
      href={href}
      target="_blank"
      rel="noopener"
    >
      Sugerir corrección o aporte
      <span class="solo-lectores"> (se abre en una pestaña nueva)</span>
    </a>
  );
}
