import { useEffect, useMemo, useRef, useState } from 'preact/hooks';
import type { JSX } from 'preact';
import {
  cargarBanco,
  ordenOpciones,
  type BancoComponente,
  type CasoPublico,
  type PreguntaPublica,
} from '../lib/banco';
import { crearAzar, semillaNueva } from '../lib/azar';
import { seleccionarDiagnostico, seleccionarPrueba } from '../lib/seleccion';
import { COMPONENTES_PRACTICA, type ComponentePractica } from '../lib/esquemas';
import { nombreComponente } from '../lib/nombres';
import { nombreEje } from '../lib/ejes';
import { obtenerProgreso, type AlmacenProgreso, type Intento } from '../lib/progreso';
import {
  calificarPrueba,
  duracionMinutos,
  formatearReloj,
  minutosProporcionales,
  textoAciertos,
  tiempoRestante,
  type AjusteTiempo,
  type ModoPrueba,
  type ResultadoPrueba,
} from '../lib/prueba';
import {
  borrarSesion,
  cargarSesion,
  guardarSesion,
  type SesionPrueba,
} from '../lib/sesion-prueba';
import {
  AREA_ACTIVA,
  EJES_REFERENCIA,
  FORMATO_DIAGNOSTICO,
  FORMATO_PRUEBA,
  FORMATO_SIMULACRO,
} from '@concurso/entrenamiento';
import { PAQUETE } from '@concurso/paquete';
import { fechaColombia } from '../lib/fechas';
import { acumularTiempo, duracionValida } from '../lib/tiempo';
import { formatearNumero } from '../lib/numeros';
import { enlace, enlaceRepaso } from '../lib/rutas';
import { AvisoAlmacen } from './partes/AvisoAlmacen';
import { EnlaceAporte, ProcedenciaPieza } from './partes/Procedencia';
import {
  ListaFuentes,
  ListaJustificaciones,
  TextoCaso,
  VistaPregunta,
  letraDe,
} from './partes/VistaPregunta';

/** localStorage puede lanzar en modo privado o con el almacenamiento bloqueado. */
export function almacenLocal(): Storage | null {
  try {
    return localStorage;
  } catch {
    return null;
  }
}

export function cargarBancos(): Promise<BancoComponente[]> {
  return Promise.all(COMPONENTES_PRACTICA.map((c) => cargarBanco(c)));
}

export function idsDeBancos(bancos: readonly BancoComponente[]): Set<string> {
  return new Set(bancos.flatMap((b) => b.preguntas.map((p) => p.id)));
}

/** Las preguntas que ya se respondieron en cualquier modo. */
function idsRespondidas(almacen: AlmacenProgreso): Set<string> {
  return new Set(almacen.intentos().map((i) => i.preguntaId));
}

export function nuevaSesion(
  modo: ModoPrueba,
  semilla: number,
  preguntas: readonly PreguntaPublica[],
  minutos: number | null
): SesionPrueba {
  const inicio = Date.now();
  return {
    modo,
    id: `${modo}-${inicio}-${semilla}`,
    semilla,
    inicio,
    minutos,
    preguntas: preguntas.map((p) => p.id),
    respuestas: {},
    actual: 0,
  };
}

const NOMBRE_PRUEBA: Record<ModoPrueba, string> = {
  diagnostico: 'diagnóstico',
  simulacro: 'simulacro',
  cuestionario: 'cuestionario',
};

/** Radiogrupo "Tiempo": normal, adicional (+50 %) o sin límite (Decisión 14, WCAG 2.2.1). */
export function SelectorTiempo(props: {
  id: string;
  base: number;
  ajuste: AjusteTiempo;
  onCambio: (a: AjusteTiempo) => void;
}): JSX.Element {
  const opciones: { valor: AjusteTiempo; texto: string }[] = [
    { valor: 'normal', texto: `${duracionMinutos(props.base, 'normal')} minutos` },
    {
      valor: 'adicional',
      texto: `${duracionMinutos(props.base, 'adicional')} minutos (tiempo adicional)`,
    },
    { valor: 'sin-limite', texto: 'Sin límite de tiempo' },
  ];
  return (
    <fieldset role="radiogroup" aria-labelledby={`${props.id}-titulo`} class="grupo-opciones">
      <legend id={`${props.id}-titulo`}>Tiempo</legend>
      {opciones.map((o) => (
        <label key={o.valor} class="casilla">
          <input
            type="radio"
            name={props.id}
            value={o.valor}
            checked={props.ajuste === o.valor}
            onChange={() => props.onCambio(o.valor)}
          />
          {o.texto}
        </label>
      ))}
    </fieldset>
  );
}

function textoFaltan(k: number): string {
  return k === 1
    ? 'Te falta 1 pregunta sin responder.'
    : `Te faltan ${k} preguntas sin responder.`;
}

/** El caso de una pregunta, o null si es suelta. */
export function casoDe(bancos: readonly BancoComponente[], p: PreguntaPublica): CasoPublico | null {
  if (!p.caso) return null;
  return bancos.find((b) => b.componente === p.componente)?.casos[p.caso] ?? null;
}

/** Tabla por componente y, debajo, el autodiagnóstico por eje (Decisión 17). */
export function TablasResultado(props: {
  resultado: ResultadoPrueba;
  componentesConLeccion: readonly ComponentePractica[];
}): JSX.Element {
  const { resultado } = props;
  return (
    <>
      <div
        class="tabla-desplazable"
        role="region"
        aria-labelledby="titulo-por-componente"
        tabIndex={0}
      >
        <table>
          <caption id="titulo-por-componente">Resultado por componente</caption>
          <thead>
            <tr>
              <th scope="col">Componente</th>
              <th scope="col">Correctas</th>
              <th scope="col">Sin responder</th>
              <th scope="col">Porcentaje</th>
            </tr>
          </thead>
          <tbody>
            {resultado.porComponente.map((f) => (
              <tr key={f.componente}>
                <th scope="row">{nombreComponente(f.componente, AREA_ACTIVA)}</th>
                <td class="numero">{f.correctas}</td>
                <td class="numero">{f.total - f.respondidas}</td>
                <td class="numero">{formatearNumero(f.porcentaje)} %</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <h3>Por eje</h3>
      <p class="formato">{EJES_REFERENCIA.etiqueta}</p>
      {resultado.porEje.length === 0 ? (
        <p>Las preguntas de esta prueba todavía no tienen ejes asignados.</p>
      ) : (
        <div class="tabla-desplazable" role="region" aria-labelledby="titulo-por-eje" tabIndex={0}>
          <table>
            <caption id="titulo-por-eje">Resultado por eje</caption>
            <thead>
              <tr>
                <th scope="col">Eje</th>
                <th scope="col">Correctas</th>
                <th scope="col">Total</th>
                <th scope="col">Porcentaje</th>
              </tr>
            </thead>
            <tbody>
              {resultado.porEje.map((f) => {
                const nombre = nombreEje(f.componente, f.eje);
                return (
                  <tr key={`${f.componente}|${f.eje}`}>
                    <th scope="row">
                      {nombre}
                      {f.repasar && (
                        <span class="repasar-eje">
                          <a href={enlaceRepaso(f.componente, props.componentesConLeccion)}>
                            Repasa este eje<span class="solo-lectores">: {nombre}</span>
                          </a>
                        </span>
                      )}
                    </th>
                    <td class="numero">{f.correctas}</td>
                    <td class="numero">{f.total}</td>
                    <td class="numero">{formatearNumero(f.porcentaje)} %</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </>
  );
}

function AnalisisErrores(props: {
  bancos: readonly BancoComponente[];
  preguntas: readonly PreguntaPublica[];
  respuestas: Readonly<Record<string, string>>;
  semilla: number;
  urlPagina: string;
}): JSX.Element {
  const errores = props.preguntas
    .map((p, i) => ({ p, numero: i + 1 }))
    .filter(({ p }) => props.respuestas[p.id] !== p.clave);

  return (
    <section class="analisis-errores" aria-labelledby="analisis-titulo">
      <h2 id="analisis-titulo">Análisis de errores</h2>
      {errores.length === 0 ? (
        <p>No tuviste errores.</p>
      ) : (
        <ol class="lista-errores">
          {errores.map(({ p, numero }) => {
            const opciones = ordenOpciones(p, props.semilla);
            const elegida = props.respuestas[p.id];
            const opcionElegida = opciones.find((o) => o.id === elegida);
            const correcta = opciones.find((o) => o.id === p.clave);
            const caso = casoDe(props.bancos, p);
            return (
              <li key={p.id} data-error={p.id}>
                <h3>Pregunta {numero}</h3>
                {caso && (
                  <details>
                    <summary>Ver el caso: {caso.titulo}</summary>
                    <TextoCaso caso={caso} />
                  </details>
                )}
                <p class="enunciado">{p.enunciado}</p>
                <p>
                  {opcionElegida
                    ? `Tu respuesta: ${letraDe(opciones, opcionElegida.id)}. ${opcionElegida.texto}`
                    : 'Sin responder'}
                </p>
                <p>
                  Respuesta correcta: {letraDe(opciones, p.clave)}. {correcta?.texto}
                </p>
                <ListaJustificaciones opciones={opciones} clave={p.clave} />
                <ListaFuentes fuentes={p.fuentes} />
                <ProcedenciaPieza procedencia={p.procedencia} />
                {caso && <ProcedenciaPieza procedencia={caso.procedencia} />}
                <p>
                  <EnlaceAporte id={p.id} titulo={p.titulo} url={props.urlPagina} />
                </p>
              </li>
            );
          })}
        </ol>
      )}
    </section>
  );
}

interface PropsFlujo {
  modo: ModoPrueba;
  bancos: readonly BancoComponente[];
  almacen: AlmacenProgreso | null;
  sesionInicial: SesionPrueba;
  urlPagina: string;
  componentesConLeccion: readonly ComponentePractica[];
  /** Lleva el foco a la primera pregunta (al empezar, no al reanudar tras una recarga). */
  enfocarAlEmpezar?: boolean;
  onPersistencia: (persistente: boolean) => void;
  onOtra: () => void;
}

/**
 * Prueba en curso y su resultado. La usan el diagnóstico, el simulacro y la "Prueba escrita"
 * del cuestionario. Guarda la sesión en cada cambio y califica una sola vez.
 */
export function FlujoPrueba(props: PropsFlujo): JSX.Element {
  const { modo, bancos, almacen } = props;
  const [sesion, setSesion] = useState<SesionPrueba>(props.sesionInicial);
  const [ahora, setAhora] = useState(() => Date.now());
  const [confirmando, setConfirmando] = useState(false);
  const [aviso, setAviso] = useState('');
  const [final, setFinal] = useState<{
    preguntas: PreguntaPublica[];
    respuestas: Record<string, string>;
    resultado: ResultadoPrueba;
  } | null>(null);

  const sesionRef = useRef(sesion);
  sesionRef.current = sesion;
  const terminandoRef = useRef(false);
  const avisados = useRef(new Set<number>());
  const encabezadoRef = useRef<HTMLHeadingElement>(null);
  const confirmacionRef = useRef<HTMLParagraphElement>(null);
  const resultadoRef = useRef<HTMLHeadingElement>(null);
  const enfocarEncabezado = useRef(false);
  // Desde cuándo está a la vista la pregunta actual; al restaurar una sesión se cuenta desde la restauración.
  const vistaDesde = useRef(Date.now());

  const porId = useMemo(
    () => new Map(bancos.flatMap((b) => b.preguntas.map((p) => [p.id, p] as const))),
    [bancos]
  );
  const preguntas = useMemo(
    () => sesion.preguntas.map((id) => porId.get(id)).filter((p): p is PreguntaPublica => !!p),
    [sesion.preguntas, porId]
  );

  const restante = final ? null : tiempoRestante(sesion.inicio, sesion.minutos, ahora);

  useEffect(() => {
    if (final || sesion.minutos === null) return;
    const tic = () => setAhora(Date.now());
    tic();
    const reloj = setInterval(tic, 1000);
    return () => clearInterval(reloj);
  }, [final, sesion.minutos]);

  useEffect(() => {
    if (restante === null || sesion.minutos === null) return;
    if (restante === 0) {
      void terminar();
      return;
    }
    // Cada aviso se da una sola vez y solo si la prueba dura más que el aviso.
    if (restante <= 60_000 && sesion.minutos > 1 && !avisados.current.has(1)) {
      avisados.current.add(1);
      avisados.current.add(10);
      setAviso('Queda 1 minuto.');
    } else if (restante <= 600_000 && sesion.minutos > 10 && !avisados.current.has(10)) {
      avisados.current.add(10);
      setAviso('Quedan 10 minutos.');
    }
  }, [restante]);

  useEffect(() => {
    if (enfocarEncabezado.current) {
      enfocarEncabezado.current = false;
      encabezadoRef.current?.focus();
    }
  }, [sesion.actual, confirmando]);

  useEffect(() => {
    if (confirmando) confirmacionRef.current?.focus();
  }, [confirmando]);

  useEffect(() => {
    if (props.enfocarAlEmpezar) encabezadoRef.current?.focus();
  }, []);

  useEffect(() => {
    if (final) resultadoRef.current?.focus();
  }, [final]);

  function actualizar(siguiente: SesionPrueba) {
    sesionRef.current = siguiente;
    setSesion(siguiente);
    const ls = almacenLocal();
    if (ls) guardarSesion(ls, siguiente);
  }

  /** Suma al tiempo de la pregunta visible lo que lleva a la vista y reinicia la cuenta. */
  function conTiempo(s: SesionPrueba): SesionPrueba {
    const ahoraMs = Date.now();
    const id = s.preguntas[s.actual];
    const desde = vistaDesde.current;
    vistaDesde.current = ahoraMs;
    if (id === undefined) return s;
    return { ...s, tiempos: acumularTiempo(s.tiempos ?? {}, id, desde, ahoraMs) };
  }

  function elegir(preguntaId: string, opcion: string) {
    if (terminandoRef.current) return;
    const s = conTiempo(sesionRef.current);
    actualizar({ ...s, respuestas: { ...s.respuestas, [preguntaId]: opcion } });
  }

  function irA(indice: number) {
    if (terminandoRef.current) return;
    if (indice < 0 || indice >= sesionRef.current.preguntas.length) return;
    const s = conTiempo(sesionRef.current);
    enfocarEncabezado.current = true;
    setConfirmando(false);
    actualizar({ ...s, actual: indice });
  }

  async function terminar(): Promise<void> {
    // Contra el doble toque y el fin de tiempo simultáneo: se califica una sola vez.
    if (terminandoRef.current) return;
    terminandoRef.current = true;
    const s = conTiempo(sesionRef.current);
    const lista = s.preguntas.map((id) => porId.get(id)).filter((p): p is PreguntaPublica => !!p);
    const resultado = calificarPrueba(
      lista,
      s.respuestas,
      modo === 'simulacro' ? FORMATO_SIMULACRO.pesos : null
    );

    const momento = new Date();
    const intentos: Intento[] = lista
      .filter((p) => s.respuestas[p.id] !== undefined)
      .map((p) => ({
        preguntaId: p.id,
        componente: p.componente,
        opcion: s.respuestas[p.id],
        correcta: s.respuestas[p.id] === p.clave,
        fecha: fechaColombia(momento),
        instante: momento.getTime(),
        modo,
        sesion: s.id,
        ...(duracionValida(s.tiempos?.[p.id] ?? 0)
          ? { duracionMs: Math.round(s.tiempos![p.id]) }
          : {}),
      }));
    // Del diagnóstico se guarda también el resultado por componente, con las omitidas en el total,
    // para que Mi ruta muestre el mismo porcentaje que la pantalla de resultado (R1 de los residuales).
    const guardarDiagnostico = modo === 'diagnostico' && lista.length > 0;
    if (almacen && (intentos.length > 0 || guardarDiagnostico)) {
      try {
        if (intentos.length > 0) await almacen.registrarIntentos(intentos);
        if (guardarDiagnostico) {
          await almacen.registrarDiagnostico({
            sesion: s.id,
            fecha: fechaColombia(momento),
            instante: momento.getTime(),
            porComponente: resultado.porComponente.map(({ componente, correctas, total }) => ({
              componente,
              correctas,
              total,
            })),
          });
        }
      } catch {
        /* se sigue: el aviso explica que no se guarda */
      }
      props.onPersistencia(almacen.persistente);
    }
    const ls = almacenLocal();
    if (ls) borrarSesion(ls, modo);
    setConfirmando(false);
    setFinal({ preguntas: lista, respuestas: s.respuestas, resultado });
  }

  function pedirTerminar() {
    const s = sesionRef.current;
    const faltan = s.preguntas.filter((id) => s.respuestas[id] === undefined).length;
    if (faltan > 0) {
      setConfirmando(true);
    } else {
      void terminar();
    }
  }

  if (final) {
    const { resultado } = final;
    return (
      <div class="resultado-prueba">
        <h2 tabIndex={-1} ref={resultadoRef}>
          Resultado
        </h2>
        {modo === 'simulacro' && (
          <>
            <p class="resultado-frase">
              Puntaje del simulacro: {formatearNumero(resultado.puntaje)} de 100.
            </p>
            {PAQUETE.prueba.minimoAprobatorio !== null && (
              <p>
                {`Referencia: la prueba eliminatoria se aprueba con ${PAQUETE.prueba.minimoAprobatorio.puntaje}/100 (${PAQUETE.prueba.minimoAprobatorio.cita}).`}
              </p>
            )}
            <p class="formato">{FORMATO_PRUEBA.notaCalificacion}</p>
          </>
        )}
        <p>
          {textoAciertos(resultado.correctas, resultado.total)}
        </p>

        <TablasResultado
          resultado={resultado}
          componentesConLeccion={props.componentesConLeccion}
        />

        {modo === 'diagnostico' && (
          <p>
            Tu plan de estudio en <a href={enlace('/entrenar/')}>Mi ruta</a> ya tiene en cuenta
            este diagnóstico.
          </p>
        )}

        <AnalisisErrores
          bancos={bancos}
          preguntas={final.preguntas}
          respuestas={final.respuestas}
          semilla={sesion.semilla}
          urlPagina={props.urlPagina}
        />

        <div class="botones-accion">
          <button type="button" onClick={props.onOtra}>
            Hacer otro {NOMBRE_PRUEBA[modo]}
          </button>
        </div>
      </div>
    );
  }

  const indice = Math.min(sesion.actual, preguntas.length - 1);
  const pregunta = preguntas[indice];
  const faltan = preguntas.filter((p) => sesion.respuestas[p.id] === undefined).length;

  return (
    <div class="prueba-en-curso">
      {restante !== null && (
        <p role="timer" aria-label="Tiempo restante" class="temporizador">
          {formatearReloj(restante)}
        </p>
      )}
      <div role="status" class="aviso-tiempo">
        {aviso && <p>{aviso}</p>}
      </div>

      <VistaPregunta
        key={pregunta.id}
        pregunta={pregunta}
        caso={casoDe(bancos, pregunta)}
        opciones={ordenOpciones(pregunta, sesion.semilla)}
        numero={indice + 1}
        total={preguntas.length}
        elegida={sesion.respuestas[pregunta.id] ?? null}
        bloqueada={false}
        onElegir={(opcion) => elegir(pregunta.id, opcion)}
        encabezadoRef={encabezadoRef}
        procedenciaSinRetro
        acciones={
          <div class="botones-accion navegacion-prueba">
            <button type="button" onClick={() => irA(indice - 1)} disabled={indice === 0}>
              Anterior
            </button>
            <button
              type="button"
              onClick={() => irA(indice + 1)}
              disabled={indice === preguntas.length - 1}
            >
              Siguiente
            </button>
          </div>
        }
      />

      <nav aria-label="Preguntas" class="mapa-preguntas">
        <ul>
          {preguntas.map((p, i) => {
            const respondida = sesion.respuestas[p.id] !== undefined;
            return (
              <li key={p.id}>
                <button
                  type="button"
                  class={respondida ? 'respondida' : ''}
                  aria-label={respondida ? `Pregunta ${i + 1}, respondida` : `Pregunta ${i + 1}`}
                  aria-current={i === indice ? 'step' : undefined}
                  onClick={() => irA(i)}
                >
                  {i + 1}
                </button>
              </li>
            );
          })}
        </ul>
      </nav>

      <div class="botones-accion">
        <button type="button" onClick={pedirTerminar}>
          Terminar y calificar
        </button>
      </div>

      {confirmando && (
        <div class="confirmacion">
          <p tabIndex={-1} ref={confirmacionRef}>
            {textoFaltan(faltan)}
          </p>
          <div class="botones-accion">
            <button type="button" onClick={() => void terminar()}>
              Sí, terminar ahora
            </button>
            <button
              type="button"
              onClick={() => {
                enfocarEncabezado.current = true;
                setConfirmando(false);
              }}
            >
              Seguir respondiendo
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

interface Props {
  modo: Exclude<ModoPrueba, 'cuestionario'>;
  urlPagina: string;
  /** Componentes con lección "qué evalúa", para el enlace "Repasa este eje". */
  componentesConLeccion: readonly ComponentePractica[];
}

/** Isla del diagnóstico y del simulacro cronometrado. */
export function Prueba({ modo, urlPagina, componentesConLeccion }: Props): JSX.Element {
  const [bancos, setBancos] = useState<BancoComponente[]>([]);
  const [almacen, setAlmacen] = useState<AlmacenProgreso | null>(null);
  const [persistente, setPersistente] = useState(true);
  const [cargando, setCargando] = useState(true);
  const [errorCarga, setErrorCarga] = useState(false);
  const [semilla, setSemilla] = useState(() => semillaNueva());
  const [ajuste, setAjuste] = useState<AjusteTiempo>('normal');
  const [sesion, setSesion] = useState<SesionPrueba | null>(null);
  const [recienEmpezada, setRecienEmpezada] = useState(false);
  // Se leen al elegir la semilla y no en cada render: si cambiaran al calificar, cambiaría la prueba en pantalla.
  const [vistas, setVistas] = useState<ReadonlySet<string>>(new Set());

  useEffect(() => {
    let cancelado = false;
    Promise.all([cargarBancos(), obtenerProgreso()])
      .then(([lista, prog]) => {
        if (cancelado) return;
        setBancos(lista);
        setAlmacen(prog);
        setVistas(idsRespondidas(prog));
        setPersistente(prog.persistente);
        const ls = almacenLocal();
        const guardada = ls ? cargarSesion(ls, modo, idsDeBancos(lista)) : null;
        if (guardada) setSesion(guardada);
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
  }, [modo]);

  function textoFormatoDiagnostico(): string {
    const { preguntasPorComponente: n, porDificultad } = FORMATO_DIAGNOSTICO;
    return porDificultad
      ? `El diagnóstico tiene hasta ${n} preguntas por componente, de fácil a difícil, sin tiempo límite.`
      : `El diagnóstico tiene unas ${n} preguntas por componente, sin tiempo límite.`;
  }

  const cuota = (c: ComponentePractica) => FORMATO_SIMULACRO.preguntasPorComponente[c];

  const seleccion = useMemo(
    () =>
      modo === 'diagnostico'
        ? seleccionarDiagnostico(bancos, FORMATO_DIAGNOSTICO, crearAzar(semilla))
        : seleccionarPrueba(bancos, cuota, crearAzar(semilla), vistas),
    [bancos, semilla, modo, vistas]
  );
  const cupo = COMPONENTES_PRACTICA.reduce((n, c) => n + cuota(c), 0);
  const minutosBase = minutosProporcionales(FORMATO_SIMULACRO.minutos, seleccion.length, cupo);
  const minutos = duracionMinutos(minutosBase, ajuste);

  function empezar() {
    if (seleccion.length === 0) return;
    const nueva = nuevaSesion(modo, semilla, seleccion, modo === 'simulacro' ? minutos : null);
    const ls = almacenLocal();
    if (ls) guardarSesion(ls, nueva);
    setRecienEmpezada(true);
    setSesion(nueva);
  }

  function otra() {
    if (almacen) setVistas(idsRespondidas(almacen));
    setSemilla(semillaNueva());
    setSesion(null);
  }

  if (cargando) return <p class="cargando">Cargando preguntas…</p>;

  if (errorCarga) {
    return (
      <p role="alert" class="error-carga">
        No se pudieron cargar las preguntas. Revisa tu conexión y recarga la página.
      </p>
    );
  }

  return (
    <div class="prueba-contenedor" data-listo="true">
      <AvisoAlmacen persistente={persistente} />

      {sesion ? (
        <FlujoPrueba
          key={sesion.id}
          modo={modo}
          bancos={bancos}
          almacen={almacen}
          sesionInicial={sesion}
          urlPagina={urlPagina}
          componentesConLeccion={componentesConLeccion}
          enfocarAlEmpezar={recienEmpezada}
          onPersistencia={setPersistente}
          onOtra={otra}
        />
      ) : (
        <div class="inicio-prueba">
          {modo === 'diagnostico' ? (
            <p>
              {textoFormatoDiagnostico()} Al final verás tu punto de partida en cada componente.
            </p>
          ) : (
            <>
              <p class="formato">{FORMATO_PRUEBA.etiqueta}</p>
              {seleccion.length > 0 && (
                <>
                  <p>
                    <strong>
                      {seleccion.length} {seleccion.length === 1 ? 'pregunta' : 'preguntas'} ·{' '}
                      {minutos === null ? 'sin límite de tiempo' : `${minutos} minutos`}
                    </strong>
                  </p>
                  {seleccion.length < cupo && (
                    <p>El banco todavía no alcanza para las {cupo} de un simulacro completo.</p>
                  )}
                  <SelectorTiempo
                    id="tiempo-simulacro"
                    base={minutosBase}
                    ajuste={ajuste}
                    onCambio={setAjuste}
                  />
                </>
              )}
            </>
          )}

          {seleccion.length === 0 ? (
            <p class="sin-preguntas">Todavía no hay preguntas para armar la prueba.</p>
          ) : (
            <div class="botones-accion">
              <button type="button" onClick={empezar}>
                {modo === 'diagnostico' ? 'Empezar el diagnóstico' : 'Empezar el simulacro'}
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
