import { useEffect, useLayoutEffect, useRef, useState } from 'preact/hooks';
import type { JSX } from 'preact';
import { casoDe, ordenOpciones, type BancoComponente, type PreguntaPublica } from '../../lib/banco';
import { nombreEje } from '../../lib/ejes';
import { fechaColombia } from '../../lib/fechas';
import { pasoPractica, retomarPractica, type EstadoPractica } from '../../lib/practica';
import type { AlmacenProgreso } from '../../lib/progreso';
import { calificarPrueba, textoAciertos } from '../../lib/prueba';
import { borrarRonda, guardarRonda, type CualRonda, type RondaGuardada } from '../../lib/ronda-guardada';
import { enlace } from '../../lib/rutas';
import { duracionValida } from '../../lib/tiempo';
import { almacenLocal } from '../Prueba';
import { Cronometro } from './Cronometro';
import { RevisionPregunta } from './RevisionPregunta';
import { VistaPregunta } from './VistaPregunta';

interface Props {
  /** Con qué nombre se guarda la ronda a medias; `null` si no se guarda. */
  cual: CualRonda | null;
  ronda: RondaGuardada;
  /** Las de `ronda.preguntas`, en el mismo orden. */
  preguntas: readonly PreguntaPublica[];
  /** La ronda venía guardada: se sigue donde iba. */
  retomada: boolean;
  bancos: readonly BancoComponente[];
  progreso: AlmacenProgreso;
  urlPagina: string;
  /** Lleva el foco a la primera pregunta: la ronda empezó con un botón que ya no está. */
  enfocarAlEmpezar?: boolean;
  onPersistencia(persistente: boolean): void;
  onCorregir(falladas: PreguntaPublica[]): void;
  onOtra(): void;
}

/**
 * Una ronda con retroalimentación, de la primera pregunta al resultado. Se monta con `key={ronda.id}`.
 * Cada respuesta se guarda primero en la ronda y después como intento: si el navegador se cierra entre las
 * dos, no queda un intento repetido.
 */
export function RondaPreguntas(props: Props): JSX.Element {
  const { cual, preguntas, bancos, progreso, urlPagina } = props;
  const [estado, setEstado] = useState<EstadoPractica>(() =>
    retomarPractica(preguntas, props.ronda.respuestas, props.ronda.indice)
  );
  const rondaRef = useRef(props.ronda);
  const encabezadoRef = useRef<HTMLHeadingElement>(null);
  const retroRef = useRef<HTMLDivElement>(null);
  const enfocar = useRef<'encabezado' | 'retro' | null>(props.enfocarAlEmpezar ? 'encabezado' : null);

  // Desde que la pregunta se pinta hasta «Responder».
  const [desde, setDesde] = useState(() => Date.now());
  const desdeRef = useRef(desde);
  const indiceVisto = estado.fase === 'preguntando' ? estado.indice : -1;
  useEffect(() => {
    if (indiceVisto < 0) return;
    const ahora = Date.now();
    desdeRef.current = ahora;
    setDesde(ahora);
  }, [indiceVisto]);

  // De diseño: así corre apenas se pinta este cambio. Con `useEffect`, el de un cambio anterior aún sin correr
  // podía gastar el destino antes de que existiera.
  useLayoutEffect(() => {
    const destino = enfocar.current;
    enfocar.current = null;
    if (destino === 'encabezado') encabezadoRef.current?.focus();
    if (destino === 'retro') retroRef.current?.focus();
  });

  function guardar(cambio: Partial<RondaGuardada>) {
    rondaRef.current = { ...rondaRef.current, ...cambio };
    const ls = almacenLocal();
    if (ls && cual) guardarRonda(ls, cual, rondaRef.current);
  }

  async function responder() {
    const res = pasoPractica(estado, { tipo: 'responder' }, preguntas);
    if (!res.respuesta || res.estado.fase !== 'respondida') return;
    const { preguntaId, opcion } = res.respuesta;
    // Un segundo toque antes de repintar no guarda otro intento.
    if (rondaRef.current.respuestas[preguntaId] !== undefined) return;
    // «Responder» desaparece: el foco va a la retroalimentación sin esperar a que se guarde el intento.
    enfocar.current = 'retro';
    setEstado(res.estado);
    const { indice } = res.estado;
    guardar({ respuestas: { ...rondaRef.current.respuestas, [preguntaId]: opcion }, indice });

    const ahora = new Date();
    const duracion = ahora.getTime() - desdeRef.current;
    // De la que estaba abierta al recargar no se sabe cuánto tardó: sin duración, para no falsear el ritmo.
    const medida = !(props.retomada && indice === props.ronda.indice) && duracionValida(duracion);
    await progreso.registrarIntentos([
      {
        ...res.respuesta,
        componente: preguntas[indice].componente,
        fecha: fechaColombia(ahora),
        instante: ahora.getTime(),
        modo: 'practica',
        sesion: rondaRef.current.id,
        ...(medida ? { duracionMs: duracion } : {}),
      },
    ]);
    props.onPersistencia(progreso.persistente);
  }

  function siguiente() {
    const res = pasoPractica(estado, { tipo: 'siguiente' }, preguntas);
    enfocar.current = 'encabezado';
    setEstado(res.estado);
    if (res.estado.fase === 'terminada') {
      const ls = almacenLocal();
      if (ls && cual) borrarRonda(ls, cual);
    } else {
      guardar({ indice: res.estado.indice });
    }
  }

  const { semilla, respuestas } = rondaRef.current;
  const deErrores = cual === 'errores';

  if (estado.fase === 'terminada') {
    const falladas = preguntas.filter((p) => respuestas[p.id] !== p.clave);
    const ejes = calificarPrueba(preguntas, respuestas, null).porEje;
    return (
      <div class="resultado-ronda">
        <h2 tabIndex={-1} ref={encabezadoRef}>
          Resultado de la ronda
        </h2>
        <p>{textoAciertos(estado.aciertos, estado.total)}</p>
        {ejes.length > 0 && (
          <ul aria-label="Aciertos por eje">
            {ejes.map((f) => (
              <li key={`${f.componente}|${f.eje}`}>
                {nombreEje(f.componente, f.eje)}: {f.correctas} de {f.total}
              </li>
            ))}
          </ul>
        )}
        {falladas.length > 0 && (
          <>
            <h3>Para corregir ({falladas.length})</h3>
            <ul class="lista-correccion">
              {falladas.map((p) => (
                <li key={p.id}>
                  <RevisionPregunta
                    pregunta={p}
                    caso={casoDe(bancos, p)}
                    elegida={respuestas[p.id]}
                    semilla={semilla}
                    urlPagina={urlPagina}
                  />
                </li>
              ))}
            </ul>
          </>
        )}
        <div class="botones-accion">
          {falladas.length > 0 && (
            <button type="button" onClick={() => props.onCorregir(falladas)}>
              {falladas.length === 1 ? 'Corregir esta ahora' : `Corregir estas ${falladas.length} ahora`}
            </button>
          )}
          <button type="button" onClick={props.onOtra}>
            {deErrores ? 'Volver a mis errores' : 'Otra ronda'}
          </button>
          <a href={enlace('/entrenar/')} class="boton-enlace">
            Volver a Mi ruta
          </a>
        </div>
      </div>
    );
  }

  const pregunta = preguntas[estado.indice];
  const respondida = estado.fase === 'respondida';
  return (
    <>
      {props.retomada && (
        <div class="ronda-retomada">
          <p>Sigues donde ibas.</p>
          <button type="button" class="boton-secundario" onClick={props.onOtra}>
            {deErrores ? 'Volver a mis errores' : 'Empezar otra ronda'}
          </button>
        </div>
      )}
      {!respondida && <Cronometro desde={desde} />}
      <VistaPregunta
        pregunta={pregunta}
        caso={casoDe(bancos, pregunta)}
        opciones={ordenOpciones(pregunta, semilla)}
        numero={estado.indice + 1}
        total={preguntas.length}
        elegida={estado.elegida}
        bloqueada={respondida}
        onElegir={(opcion) => setEstado(pasoPractica(estado, { tipo: 'elegir', opcion }, preguntas).estado)}
        encabezadoRef={encabezadoRef}
        acciones={
          respondida ? null : (
            <div class="botones-accion">
              <button type="button" onClick={() => void responder()} disabled={estado.elegida === null}>
                Responder
              </button>
            </div>
          )
        }
        accionesTrasRetro={
          respondida ? (
            <div class="botones-accion">
              <button type="button" onClick={siguiente}>
                {estado.indice === preguntas.length - 1 ? 'Ver resultado' : 'Siguiente pregunta'}
              </button>
            </div>
          ) : null
        }
        retroalimentacion={
          estado.fase === 'respondida' ? { correcta: estado.correcta, urlPagina, ref: retroRef } : null
        }
      />
    </>
  );
}
