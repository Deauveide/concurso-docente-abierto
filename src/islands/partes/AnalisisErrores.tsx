import type { JSX } from 'preact';
import { casoDe, type BancoComponente, type PreguntaPublica } from '../../lib/banco';
import { RevisionPregunta } from './RevisionPregunta';

/**
 * Las preguntas de una prueba o ronda ya calificada, plegadas: primero las falladas y sin responder; las
 * acertadas van juntas en otro pliegue, para que el resultado no se vuelva una página interminable.
 */
export function AnalisisErrores(props: {
  bancos: readonly BancoComponente[];
  preguntas: readonly PreguntaPublica[];
  respuestas: Readonly<Record<string, string>>;
  semilla: number;
  urlPagina: string;
}): JSX.Element {
  const numeradas = props.preguntas.map((p, i) => ({ p, numero: i + 1 }));
  const errores = numeradas.filter(({ p }) => props.respuestas[p.id] !== p.clave);
  const aciertos = numeradas.filter(({ p }) => props.respuestas[p.id] === p.clave);
  const revision = ({ p, numero }: { p: PreguntaPublica; numero: number }) => (
    <RevisionPregunta
      pregunta={p}
      caso={casoDe(props.bancos, p)}
      elegida={props.respuestas[p.id]}
      semilla={props.semilla}
      numero={numero}
      urlPagina={props.urlPagina}
    />
  );

  return (
    <section class="analisis-errores" aria-labelledby="analisis-titulo">
      <h2 id="analisis-titulo">Análisis de errores</h2>
      {errores.length === 0 ? (
        <p>No tuviste errores.</p>
      ) : (
        <ul class="lista-correccion">
          {errores.map((e) => (
            <li key={e.p.id} data-error={e.p.id}>
              {revision(e)}
            </li>
          ))}
        </ul>
      )}
      {aciertos.length > 0 && (
        <details class="aciertos">
          <summary>Ver también las que acertaste ({aciertos.length})</summary>
          <ul class="lista-correccion">
            {aciertos.map((a) => (
              <li key={a.p.id} data-acierto={a.p.id}>
                {revision(a)}
              </li>
            ))}
          </ul>
        </details>
      )}
    </section>
  );
}
