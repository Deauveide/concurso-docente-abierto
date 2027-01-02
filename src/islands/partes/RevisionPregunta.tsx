import type { JSX } from 'preact';
import { ordenOpciones, type CasoPublico, type PreguntaPublica } from '../../lib/banco';
import { recortar } from '../../lib/textos';
import { EnlaceLeccion } from './EnlaceLeccion';
import { EnlaceAporte, ProcedenciaDePregunta } from './Procedencia';
import { ListaFuentes, ListaJustificaciones, TextoCaso, letraDe } from './VistaPregunta';

/** Una pregunta ya respondida, plegada: el resumen es el comienzo del enunciado. */
export function RevisionPregunta(props: {
  pregunta: PreguntaPublica;
  caso: CasoPublico | null;
  /** La opción que se eligió, o nada si quedó sin responder. */
  elegida: string | undefined;
  /** La de la ronda o la prueba: las opciones salen en el orden en que se vieron. */
  semilla: number;
  numero?: number;
  urlPagina: string;
}): JSX.Element {
  const { pregunta: p, caso, numero } = props;
  const opciones = ordenOpciones(p, props.semilla);
  const elegida = opciones.find((o) => o.id === props.elegida);
  const correcta = opciones.find((o) => o.id === p.clave);
  return (
    <details class="revision-pregunta">
      <summary>
        {numero !== undefined && `Pregunta ${numero}. `}
        {recortar(p.enunciado, 80)}
      </summary>
      {caso && (
        <details>
          <summary>Ver el caso: {caso.titulo}</summary>
          <TextoCaso caso={caso} />
        </details>
      )}
      <p class="enunciado">{p.enunciado}</p>
      <p>{elegida ? `Tu respuesta: ${letraDe(opciones, elegida.id)}. ${elegida.texto}` : 'Sin responder'}</p>
      <p>
        Respuesta correcta: {letraDe(opciones, p.clave)}. {correcta?.texto}
      </p>
      <ListaJustificaciones opciones={opciones} clave={p.clave} />
      {props.elegida !== p.clave && <EnlaceLeccion leccion={p.leccion} />}
      <ListaFuentes fuentes={p.fuentes} />
      <ProcedenciaDePregunta pregunta={p} caso={caso} />
      <p>
        <EnlaceAporte id={p.id} titulo={p.titulo} url={props.urlPagina} />
      </p>
    </details>
  );
}
