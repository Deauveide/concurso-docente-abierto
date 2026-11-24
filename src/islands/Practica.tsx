import { useEffect, useMemo, useRef, useState } from 'preact/hooks';
import type { JSX } from 'preact';
import {
  cargarBanco,
  ordenOpciones,
  parrafos,
  type BancoComponente,
  type OpcionPublica,
  type PreguntaPublica,
} from '../lib/banco';
import { crearAzar, semillaNueva } from '../lib/azar';
import { ordenarParaPractica } from '../lib/seleccion';
import type { ComponentePractica, Contexto } from '../lib/esquemas';
import { NOMBRES_CONTEXTO } from '../lib/nombres';
import {
  ESTADO_INICIAL_PRACTICA,
  pasoPractica,
  type EstadoPractica,
} from '../lib/practica';
import { obtenerProgreso, type AlmacenProgreso } from '../lib/progreso';
import { fechaColombia } from '../lib/fechas';
import { enlace } from '../lib/rutas';
import { AvisoAlmacen } from './partes/AvisoAlmacen';
import { EnlaceAporte, ProcedenciaPieza } from './partes/Procedencia';

interface Props {
  componente: ComponentePractica;
  urlPagina: string;
}

const LETRAS_VISIBLES = ['A', 'B', 'C', 'D'];

export function Practica({ componente, urlPagina }: Props): JSX.Element {
  const [banco, setBanco] = useState<BancoComponente | null>(null);
  const [errorCarga, setErrorCarga] = useState(false);
  const [cargando, setCargando] = useState(true);
  const [contextoFiltro, setContextoFiltro] = useState<Contexto | ''>('');
  const [semilla, setSemilla] = useState(1);
  const [preguntasRonda, setPreguntasRonda] = useState<PreguntaPublica[]>([]);
  const [estado, setEstado] = useState<EstadoPractica>(ESTADO_INICIAL_PRACTICA);
  const [almacen, setAlmacen] = useState<AlmacenProgreso | null>(null);
  const [persistente, setPersistente] = useState(true);

  const retroRef = useRef<HTMLDivElement>(null);
  const encabezadoRef = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    let cancelado = false;
    Promise.all([cargarBanco(componente), obtenerProgreso()])
      .then(([bancoData, prog]) => {
        if (cancelado) return;
        setBanco(bancoData);
        setAlmacen(prog);
        setPersistente(prog.persistente);
        setCargando(false);
      })
      .catch(() => {
        if (cancelado) return;
        setErrorCarga(true);
        setCargando(false);
      });

    return () => {
      cancelado = true;
    };
  }, [componente]);

  // Preparar ronda cuando carga el banco o cambia el filtro de contexto
  useEffect(() => {
    if (!banco) return;
    const nuevaSemilla = semillaNueva();
    setSemilla(nuevaSemilla);
    const azar = crearAzar(nuevaSemilla);
    const seleccionadas = ordenarParaPractica(
      banco,
      azar,
      contextoFiltro === '' ? undefined : contextoFiltro
    );
    setPreguntasRonda(seleccionadas);
    setEstado(ESTADO_INICIAL_PRACTICA);
  }, [banco, contextoFiltro]);

  const contextosDisponibles = useMemo(() => {
    if (!banco) return [];
    const setCtx = new Set<Contexto>();
    for (const p of banco.preguntas) {
      for (const c of p.contextos) setCtx.add(c);
      if (p.caso && banco.casos[p.caso]) {
        for (const c of banco.casos[p.caso].contextos) setCtx.add(c);
      }
    }
    return [...setCtx].sort();
  }, [banco]);

  const preguntaActual =
    estado.fase !== 'terminada' ? preguntasRonda[estado.indice] : null;

  const casoActual =
    preguntaActual?.caso && banco?.casos[preguntaActual.caso]
      ? banco.casos[preguntaActual.caso]
      : null;

  const opcionesBarajadas = useMemo(() => {
    if (!preguntaActual) return [];
    return ordenOpciones(preguntaActual, semilla);
  }, [preguntaActual, semilla]);

  function elegir(opcionId: string) {
    const res = pasoPractica(estado, { tipo: 'elegir', opcion: opcionId }, preguntasRonda);
    setEstado(res.estado);
  }

  async function responder() {
    const res = pasoPractica(estado, { tipo: 'responder' }, preguntasRonda);
    setEstado(res.estado);

    if (res.respuesta && almacen) {
      const ahora = new Date();
      await almacen.registrarIntentos([
        {
          ...res.respuesta,
          componente,
          fecha: fechaColombia(ahora),
          instante: ahora.getTime(),
          modo: 'practica',
        },
      ]);
      setPersistente(almacen.persistente);
    }

    // Foco en retroalimentación
    setTimeout(() => {
      retroRef.current?.focus();
    }, 50);
  }

  function siguiente() {
    const res = pasoPractica(estado, { tipo: 'siguiente' }, preguntasRonda);
    setEstado(res.estado);
    if (res.estado.fase !== 'terminada') {
      setTimeout(() => {
        encabezadoRef.current?.focus();
      }, 50);
    }
  }

  function reiniciar() {
    if (!banco) return;
    const nuevaSemilla = semillaNueva();
    setSemilla(nuevaSemilla);
    const azar = crearAzar(nuevaSemilla);
    const seleccionadas = ordenarParaPractica(
      banco,
      azar,
      contextoFiltro === '' ? undefined : contextoFiltro
    );
    setPreguntasRonda(seleccionadas);
    setEstado(ESTADO_INICIAL_PRACTICA);
  }

  if (cargando) {
    return <p class="cargando">Cargando preguntas…</p>;
  }

  if (errorCarga) {
    return (
      <p role="alert" class="error-carga">
        No se pudieron cargar las preguntas. Revisa tu conexión y recarga la página.
      </p>
    );
  }

  if (!banco || banco.preguntas.length === 0) {
    return (
      <p class="sin-preguntas">
        Todavía no hay preguntas de este componente. Se agregan en las próximas entregas.
      </p>
    );
  }

  if (estado.fase === 'terminada') {
    return (
      <div class="practica-contenedor" data-listo="true">
        <AvisoAlmacen persistente={persistente} />
        <h2>Resultado de la ronda</h2>
        <p>
          Acertaste {estado.aciertos} de {estado.total} preguntas.
        </p>
        <div class="acciones-ronda">
          <button type="button" onClick={reiniciar}>
            Practicar otra ronda
          </button>
          <a href={enlace('/entrenar/')} class="boton-enlace">
            Volver a Mi ruta
          </a>
        </div>
      </div>
    );
  }

  if (!preguntaActual) {
    return (
      <p class="sin-preguntas">
        No hay preguntas que coincidan con el contexto seleccionado.
      </p>
    );
  }

  const letraCorrecta =
    LETRAS_VISIBLES[opcionesBarajadas.findIndex((o) => o.id === preguntaActual.clave)];
  const textoCorrecto = opcionesBarajadas.find(
    (o) => o.id === preguntaActual.clave
  )?.texto;

  return (
    <div class="practica-contenedor" data-listo="true">
      <AvisoAlmacen persistente={persistente} />

      {contextosDisponibles.length > 0 && (
        <div class="filtro-contexto-grupo">
          <label for="filtro-contexto">Contexto de los casos</label>
          <select
            id="filtro-contexto"
            value={contextoFiltro}
            onChange={(e) => setContextoFiltro((e.target as HTMLSelectElement).value as Contexto | '')}
            disabled={estado.fase === 'respondida'}
          >
            <option value="">Todos los contextos</option>
            {contextosDisponibles.map((ctx) => (
              <option key={ctx} value={ctx}>
                {NOMBRES_CONTEXTO[ctx] ?? ctx}
              </option>
            ))}
          </select>
        </div>
      )}

      <article data-pregunta={preguntaActual.id}>
        <h2 tabIndex={-1} ref={encabezadoRef}>
          Pregunta {estado.indice + 1} de {preguntasRonda.length}
        </h2>

        {casoActual && (
          <section class="caso">
            <h3>Caso: {casoActual.titulo}</h3>
            {parrafos(casoActual.texto).map((parr, i) => (
              <p key={i}>{parr}</p>
            ))}
            {casoActual.atribucion && (
              <p class="atribucion">
                <small>{casoActual.atribucion}</small>
              </p>
            )}
          </section>
        )}

        <p class="enunciado">{preguntaActual.enunciado}</p>

        <fieldset class="opciones-grupo">
          <legend>Opciones de respuesta</legend>
          {opcionesBarajadas.map((opcion, idx) => {
            const letra = LETRAS_VISIBLES[idx];
            const marcada = estado.elegida === opcion.id;
            return (
              <label
                key={opcion.id}
                class={`opcion-item ${marcada ? 'marcada' : ''}`}
              >
                <input
                  type="radio"
                  name="opcion"
                  value={opcion.id}
                  checked={marcada}
                  onChange={() => elegir(opcion.id)}
                  disabled={estado.fase === 'respondida'}
                />
                <span class="opcion-texto">
                  <strong>{letra}.</strong> {opcion.texto}
                </span>
              </label>
            );
          })}
        </fieldset>

        <div class="botones-accion">
          {estado.fase === 'preguntando' ? (
            <button
              type="button"
              onClick={responder}
              disabled={estado.elegida === null}
            >
              Responder
            </button>
          ) : (
            <button type="button" onClick={siguiente}>
              {estado.indice === preguntasRonda.length - 1
                ? 'Ver resultado'
                : 'Siguiente pregunta'}
            </button>
          )}
        </div>

        {estado.fase === 'respondida' && (
          <div aria-live="polite" tabIndex={-1} ref={retroRef} class="retroalimentacion">
            <p class={estado.correcta ? 'retro-acierto' : 'retro-error'}>
              {estado.correcta
                ? '¡Correcto!'
                : `Incorrecto. La respuesta correcta es la ${letraCorrecta}: ${textoCorrecto}.`}
            </p>

            <h3>Por qué</h3>
            <ul class="justificaciones">
              {opcionesBarajadas.map((opcion, idx) => {
                const letra = LETRAS_VISIBLES[idx];
                const esClave = opcion.id === preguntaActual.clave;
                return (
                  <li key={opcion.id}>
                    <strong>{letra}.</strong> {opcion.texto} —{' '}
                    <em>{esClave ? 'Correcta' : 'Incorrecta'}</em>: {opcion.justificacion}
                  </li>
                );
              })}
            </ul>

            {preguntaActual.fuentes.length > 0 && (
              <div class="fuentes-seccion">
                <h3>Fuentes</h3>
                <ul>
                  {preguntaActual.fuentes.map((f, i) => (
                    <li key={i}>
                      <a href={f.url} target="_blank" rel="noopener">
                        {f.titulo}
                      </a>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            <ProcedenciaPieza procedencia={preguntaActual.procedencia} />
            {casoActual && <ProcedenciaPieza procedencia={casoActual.procedencia} />}

            <p>
              <EnlaceAporte
                id={preguntaActual.id}
                titulo={preguntaActual.titulo}
                url={urlPagina}
              />
            </p>
          </div>
        )}
      </article>
    </div>
  );
}
