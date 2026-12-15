import { useEffect, useMemo, useRef, useState } from 'preact/hooks';
import type { JSX } from 'preact';
import {
  cargarBanco,
  ordenOpciones,
  type BancoComponente,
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
import { textoAciertos } from '../lib/prueba';
import { fechaColombia } from '../lib/fechas';
import { duracionValida } from '../lib/tiempo';
import { enlace } from '../lib/rutas';
import { AvisoAlmacen } from './partes/AvisoAlmacen';
import { Cronometro } from './partes/Cronometro';
import { VistaPregunta } from './partes/VistaPregunta';

interface Props {
  componente: ComponentePractica;
  urlPagina: string;
}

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
  const enfocarRetro = useRef(false);
  // Desde que la pregunta se pinta hasta «Responder».
  const [desde, setDesde] = useState(() => Date.now());
  const desdeRef = useRef(desde);
  const indiceVisto = estado.fase === 'preguntando' ? estado.indice : -1;
  useEffect(() => {
    if (indiceVisto < 0) return;
    const ahora = Date.now();
    desdeRef.current = ahora;
    setDesde(ahora);
  }, [indiceVisto, preguntasRonda]);

  useEffect(() => {
    if (enfocarRetro.current && retroRef.current) {
      enfocarRetro.current = false;
      retroRef.current.focus();
    }
  });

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
    // "Responder" desaparece al responder: el foco va a la retroalimentación en cuanto se pinta,
    // sin esperar a que termine de guardarse el intento.
    if (res.estado.fase === 'respondida') enfocarRetro.current = true;
    setEstado(res.estado);

    if (res.respuesta && almacen) {
      const ahora = new Date();
      const duracion = ahora.getTime() - desdeRef.current;
      await almacen.registrarIntentos([
        {
          ...res.respuesta,
          componente,
          fecha: fechaColombia(ahora),
          instante: ahora.getTime(),
          modo: 'practica',
          ...(duracionValida(duracion) ? { duracionMs: duracion } : {}),
        },
      ]);
      setPersistente(almacen.persistente);
    }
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
          {textoAciertos(estado.aciertos, estado.total)}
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

  return (
    <div class="practica-contenedor" data-listo="true">
      <AvisoAlmacen persistente={persistente} />
      {estado.fase === 'preguntando' && <Cronometro desde={desde} />}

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

      <VistaPregunta
        pregunta={preguntaActual}
        caso={casoActual}
        opciones={opcionesBarajadas}
        numero={estado.indice + 1}
        total={preguntasRonda.length}
        elegida={estado.elegida}
        bloqueada={estado.fase === 'respondida'}
        onElegir={elegir}
        encabezadoRef={encabezadoRef}
        acciones={
          estado.fase === 'preguntando' ? (
            <div class="botones-accion">
              <button
                type="button"
                onClick={responder}
                disabled={estado.elegida === null}
              >
                Responder
              </button>
            </div>
          ) : null
        }
        accionesTrasRetro={
          estado.fase === 'respondida' ? (
            <div class="botones-accion">
              <button type="button" onClick={siguiente}>
                {estado.indice === preguntasRonda.length - 1
                  ? 'Ver resultado'
                  : 'Siguiente pregunta'}
              </button>
            </div>
          ) : null
        }
        retroalimentacion={
          estado.fase === 'respondida'
            ? { correcta: estado.correcta, urlPagina, ref: retroRef }
            : null
        }
      />
    </div>
  );
}
