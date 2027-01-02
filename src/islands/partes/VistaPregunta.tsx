import type { ComponentChildren, JSX, Ref } from 'preact';
import {
  parrafos,
  type CasoPublico,
  type FuentePublica,
  type OpcionPublica,
  type PreguntaPublica,
} from '../../lib/banco';
import { conPuntoFinal } from '../../lib/textos';
import { EnlaceLeccion } from './EnlaceLeccion';
import { EnlaceAporte, ProcedenciaDePregunta } from './Procedencia';

/** La letra depende de la posición en pantalla, no del id de la opción (Decisión 15). */
export const LETRAS_VISIBLES = ['A', 'B', 'C', 'D'];

export function letraDe(opciones: readonly OpcionPublica[], opcionId: string): string {
  return LETRAS_VISIBLES[opciones.findIndex((o) => o.id === opcionId)] ?? '';
}

export function ListaJustificaciones(props: {
  opciones: readonly OpcionPublica[];
  clave: string;
}): JSX.Element {
  return (
    <ul class="justificaciones">
      {props.opciones.map((opcion, idx) => (
        <li key={opcion.id}>
          <strong>{LETRAS_VISIBLES[idx]}.</strong> {opcion.texto} —{' '}
          <em>{opcion.id === props.clave ? 'Correcta' : 'Incorrecta'}</em>: {opcion.justificacion}
        </li>
      ))}
    </ul>
  );
}

export function ListaFuentes(props: { fuentes: readonly FuentePublica[] }): JSX.Element | null {
  if (props.fuentes.length === 0) return null;
  return (
    <div class="fuentes-seccion">
      <h3>Fuentes</h3>
      <ul>
        {props.fuentes.map((f, i) => (
          <li key={i}>
            <a href={f.url} target="_blank" rel="noopener">
              {f.titulo}
            </a>
          </li>
        ))}
      </ul>
    </div>
  );
}

export function TextoCaso(props: { caso: CasoPublico }): JSX.Element {
  const { caso } = props;
  return (
    <section class="caso">
      <h3>Caso: {caso.titulo}</h3>
      {parrafos(caso.texto).map((parr, i) => (
        <p key={i}>{parr}</p>
      ))}
      {caso.atribucion && (
        <p class="atribucion">
          <small>{caso.atribucion}</small>
        </p>
      )}
    </section>
  );
}

interface Props {
  pregunta: PreguntaPublica;
  caso: CasoPublico | null;
  /** Opciones en el orden de pantalla (ya barajadas). */
  opciones: readonly OpcionPublica[];
  numero: number;
  total: number;
  elegida: string | null;
  bloqueada: boolean;
  onElegir: (opcionId: string) => void;
  encabezadoRef?: Ref<HTMLHeadingElement>;
  /** Botones que van entre las opciones y la retroalimentación. */
  acciones?: ComponentChildren;
  /**
   * Botones que van debajo de la retroalimentación, como "Siguiente pregunta". Quedan lejos de "Responder"
   * para que un doble toque en el celular no salte la justificación antes de leerla.
   */
  accionesTrasRetro?: ComponentChildren;
  /** Retroalimentación al responder, con fuentes y procedencia. */
  retroalimentacion?: {
    correcta: boolean;
    urlPagina: string;
    ref?: Ref<HTMLDivElement>;
  } | null;
  /** En las pruebas no hay retroalimentación inmediata: la procedencia va debajo de las acciones. */
  procedenciaSinRetro?: boolean;
}

/** Caso, enunciado, opciones y, si se respondió, la retroalimentación con fuentes y procedencia. */
export function VistaPregunta(props: Props): JSX.Element {
  const { pregunta, caso, opciones, elegida, bloqueada, retroalimentacion } = props;
  const letraCorrecta = letraDe(opciones, pregunta.clave);
  const textoCorrecto = opciones.find((o) => o.id === pregunta.clave)?.texto ?? '';

  return (
    <article data-pregunta={pregunta.id}>
      <h2 tabIndex={-1} ref={props.encabezadoRef}>
        Pregunta {props.numero} de {props.total}
      </h2>

      {caso && <TextoCaso caso={caso} />}

      <p class="enunciado">{pregunta.enunciado}</p>

      <fieldset class="opciones-grupo">
        <legend>Opciones de respuesta</legend>
        {opciones.map((opcion, idx) => {
          const marcada = elegida === opcion.id;
          return (
            <label key={opcion.id} class={`opcion-item ${marcada ? 'marcada' : ''}`}>
              <input
                type="radio"
                name="opcion"
                value={opcion.id}
                checked={marcada}
                onChange={() => props.onElegir(opcion.id)}
                disabled={bloqueada}
              />
              <span class="opcion-texto">
                <strong>{LETRAS_VISIBLES[idx]}.</strong> {opcion.texto}
              </span>
            </label>
          );
        })}
      </fieldset>

      {props.acciones}

      {retroalimentacion ? (
        <div
          aria-live="polite"
          tabIndex={-1}
          ref={retroalimentacion.ref}
          class="retroalimentacion"
        >
          <p class={retroalimentacion.correcta ? 'retro-acierto' : 'retro-error'}>
            {retroalimentacion.correcta
              ? '¡Correcto!'
              : `Incorrecto. La respuesta correcta es la ${letraCorrecta}: ${conPuntoFinal(textoCorrecto)}`}
          </p>

          <h3>Por qué</h3>
          <ListaJustificaciones opciones={opciones} clave={pregunta.clave} />

          {!retroalimentacion.correcta && <EnlaceLeccion leccion={pregunta.leccion} />}

          <ListaFuentes fuentes={pregunta.fuentes} />

          <ProcedenciaDePregunta pregunta={pregunta} caso={caso} />

          <p>
            <EnlaceAporte
              id={pregunta.id}
              titulo={pregunta.titulo}
              url={retroalimentacion.urlPagina}
            />
          </p>
        </div>
      ) : props.procedenciaSinRetro ? (
        <ProcedenciaDePregunta pregunta={pregunta} caso={caso} />
      ) : null}

      {props.accionesTrasRetro}
    </article>
  );
}
