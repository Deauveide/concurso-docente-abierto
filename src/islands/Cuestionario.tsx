import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'preact/hooks';
import type { JSX } from 'preact';
import { ordenOpciones, type BancoComponente, type PreguntaPublica } from '../lib/banco';
import { crearAzar, semillaNueva } from '../lib/azar';
import { COMPONENTES_PRACTICA, type ComponentePractica } from '../lib/esquemas';
import { nombreComponente } from '../lib/nombres';
import { obtenerProgreso, type AlmacenProgreso } from '../lib/progreso';
import { ESTADO_INICIAL_PRACTICA, pasoPractica, type EstadoPractica } from '../lib/practica';
import { calificarPrueba, duracionMinutos, textoAciertos, type AjusteTiempo } from '../lib/prueba';
import { cargarSesion, guardarSesion, type SesionPrueba } from '../lib/sesion-prueba';
import {
  disponibles,
  filtrarBancos,
  seleccionarCuestionario,
  type ModoCuestionario,
} from '../lib/cuestionario';
import {
  AREA_ACTIVA,
  CUESTIONARIO,
  EJES_REFERENCIA,
  MINUTOS_POR_PREGUNTA,
} from '@concurso/entrenamiento';
import { fechaColombia } from '../lib/fechas';
import { duracionValida } from '../lib/tiempo';
import { AnalisisErrores } from './partes/AnalisisErrores';
import { AvisoAlmacen } from './partes/AvisoAlmacen';
import { Cronometro } from './partes/Cronometro';
import { VistaPregunta } from './partes/VistaPregunta';
import {
  FlujoPrueba,
  SelectorTiempo,
  TablasResultado,
  almacenLocal,
  cargarBancos,
  idsDeBancos,
  nuevaSesion,
} from './Prueba';

interface Props {
  urlPagina: string;
  /** Componentes con lección "qué evalúa", para el enlace "Repasa este eje". */
  componentesConLeccion: readonly ComponentePractica[];
}

type SeleccionEjes = Partial<Record<ComponentePractica, string[]>>;

interface Ronda {
  id: string;
  semilla: number;
  preguntas: PreguntaPublica[];
  estado: EstadoPractica;
  respuestas: Record<string, string>;
}

const MODOS: { valor: ModoCuestionario; texto: string; ayuda: string }[] = [
  {
    valor: 'retroalimentacion',
    texto: 'Retroalimentación',
    ayuda: 'Respondes pregunta por pregunta y ves la justificación de cada opción en cuanto respondes.',
  },
  {
    valor: 'prueba-escrita',
    texto: 'Prueba escrita',
    ayuda: 'Respondes con tiempo, como en la prueba, y ves la retroalimentación al final.',
  },
];

function textoDisponibles(n: number): string {
  if (n === 0) return 'No hay preguntas con esta selección.';
  if (n === 1) return 'Hay 1 pregunta disponible con esta selección.';
  return `Hay ${n} preguntas disponibles con esta selección.`;
}

/** Marcar todos los ejes de un componente equivale a no filtrarlo: entran también sus preguntas sin ejes. */
function ejesEfectivos(ejes: SeleccionEjes): SeleccionEjes {
  const efectivos: SeleccionEjes = {};
  for (const c of COMPONENTES_PRACTICA) {
    const elegidos = ejes[c] ?? [];
    const todos = EJES_REFERENCIA.porComponente[c].every((e) => elegidos.includes(e.id));
    efectivos[c] = todos ? [] : elegidos;
  }
  return efectivos;
}

/**
 * Lo que llega en la dirección, sin lo que no exista: `?ejes=<componente>/<eje>,…` o, para un solo eje,
 * `?componente=…&eje=…`. Si la lista trae algún eje válido, manda ella. `modo=prueba` abre «Prueba escrita».
 * Sin nada válido, `null`.
 */
export function seleccionDeDireccion(
  consulta: string
): { componentes: ComponentePractica[]; ejes: SeleccionEjes; modo: 'retroalimentacion' | 'prueba' | null } | null {
  const params = new URLSearchParams(consulta);
  const pares = (params.get('ejes') ?? '').split(',');
  const ejes: SeleccionEjes = {};
  for (const c of COMPONENTES_PRACTICA) {
    const validos = EJES_REFERENCIA.porComponente[c].map((e) => e.id).filter((id) => pares.includes(`${c}/${id}`));
    if (validos.length > 0) ejes[c] = validos;
  }
  let componentes = COMPONENTES_PRACTICA.filter((c) => ejes[c]);
  if (componentes.length === 0) {
    componentes = COMPONENTES_PRACTICA.filter((c) => c === params.get('componente'));
    if (componentes.length === 0) return null;
    const eje = params.get('eje');
    const c = componentes[0];
    if (eje !== null && EJES_REFERENCIA.porComponente[c].some((e) => e.id === eje)) ejes[c] = [eje];
  }
  const modo = params.get('modo');
  return { componentes, ejes, modo: modo === 'prueba' || modo === 'retroalimentacion' ? modo : null };
}

/** Isla del cuestionario a medida (Decisión 16). */
export function Cuestionario({ urlPagina, componentesConLeccion }: Props): JSX.Element {
  const [bancos, setBancos] = useState<BancoComponente[]>([]);
  const [almacen, setAlmacen] = useState<AlmacenProgreso | null>(null);
  const [persistente, setPersistente] = useState(true);
  const [cargando, setCargando] = useState(true);
  const [errorCarga, setErrorCarga] = useState(false);

  const [modo, setModo] = useState<ModoCuestionario>('retroalimentacion');
  const [componentes, setComponentes] = useState<ComponentePractica[]>([...COMPONENTES_PRACTICA]);
  const [ejes, setEjes] = useState<SeleccionEjes>({});
  const [cuantas, setCuantas] = useState<number>(CUESTIONARIO.tamanoInicial);
  const [ajuste, setAjuste] = useState<AjusteTiempo>('normal');
  const [semilla, setSemilla] = useState(() => semillaNueva());

  const [sesion, setSesion] = useState<SesionPrueba | null>(null);
  const [recienEmpezada, setRecienEmpezada] = useState(false);
  // Una prueba guardada, cuando la dirección pide otros temas: la persona elige cuál sigue.
  const [aMedias, setAMedias] = useState<SesionPrueba | null>(null);
  const [ronda, setRonda] = useState<Ronda | null>(null);

  const registrados = useRef(new Set<string>());
  const encabezadoRef = useRef<HTMLHeadingElement>(null);
  const retroRef = useRef<HTMLDivElement>(null);
  const resultadoRef = useRef<HTMLHeadingElement>(null);
  const configuracionRef = useRef<HTMLDivElement>(null);
  const enfocar = useRef<'encabezado' | 'retro' | 'resultado' | 'configuracion' | null>(null);
  // Desde que la pregunta se pinta hasta «Responder» (modo con retroalimentación).
  const [desde, setDesde] = useState(() => Date.now());
  const desdeRef = useRef(desde);
  const idRonda = ronda?.id;
  const indiceVisto = ronda && ronda.estado.fase === 'preguntando' ? ronda.estado.indice : -1;
  useEffect(() => {
    if (indiceVisto < 0) return;
    const ahora = Date.now();
    desdeRef.current = ahora;
    setDesde(ahora);
  }, [idRonda, indiceVisto]);

  useEffect(() => {
    let cancelado = false;
    // Mi ruta enlaza con uno o varios ejes: se abre con solo esos componentes y esos ejes marcados.
    const deLaDireccion = seleccionDeDireccion(window.location.search);
    if (deLaDireccion) {
      setComponentes(deLaDireccion.componentes);
      setEjes(deLaDireccion.ejes);
      if (deLaDireccion.modo === 'prueba') setModo('prueba-escrita');
    }
    Promise.all([cargarBancos(), obtenerProgreso()])
      .then(([lista, prog]) => {
        if (cancelado) return;
        setBancos(lista);
        setAlmacen(prog);
        setPersistente(prog.persistente);
        const ls = almacenLocal();
        const guardada = ls ? cargarSesion(ls, 'cuestionario', idsDeBancos(lista)) : null;
        if (guardada && deLaDireccion) setAMedias(guardada);
        else if (guardada) setSesion(guardada);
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
  }, []);

  // De diseño: así corre apenas se pinta este cambio. Con `useEffect`, el de un cambio anterior aún sin correr
  // podía gastar el destino antes de que existiera.
  useLayoutEffect(() => {
    const destino = enfocar.current;
    enfocar.current = null;
    if (destino === 'encabezado') encabezadoRef.current?.focus();
    if (destino === 'retro') retroRef.current?.focus();
    if (destino === 'resultado') resultadoRef.current?.focus();
    if (destino === 'configuracion') configuracionRef.current?.focus();
  });

  const filtrados = useMemo(
    () => filtrarBancos(bancos, { componentes, ejes: ejesEfectivos(ejes) }),
    [bancos, componentes, ejes]
  );
  const hay = disponibles(filtrados);
  const seleccion = useMemo(
    () => seleccionarCuestionario(filtrados, cuantas, crearAzar(semilla)),
    [filtrados, cuantas, semilla]
  );

  function alternarComponente(c: ComponentePractica, marcado: boolean) {
    setComponentes((actual) =>
      marcado
        ? COMPONENTES_PRACTICA.filter((x) => x === c || actual.includes(x))
        : actual.filter((x) => x !== c)
    );
    if (!marcado) setEjes((actual) => ({ ...actual, [c]: [] }));
  }

  function alternarEje(c: ComponentePractica, eje: string, marcado: boolean) {
    setEjes((actual) => {
      const previos = actual[c] ?? [];
      const siguientes = marcado ? [...previos, eje] : previos.filter((e) => e !== eje);
      return { ...actual, [c]: siguientes };
    });
    // Marcar un eje incluye su componente.
    if (marcado) {
      setComponentes((actual) => COMPONENTES_PRACTICA.filter((x) => x === c || actual.includes(x)));
    }
  }

  function seleccionarTodo() {
    setComponentes([...COMPONENTES_PRACTICA]);
    const todos: SeleccionEjes = {};
    for (const c of COMPONENTES_PRACTICA) {
      todos[c] = EJES_REFERENCIA.porComponente[c].map((e) => e.id);
    }
    setEjes(todos);
  }

  function abrirPrueba(s: SesionPrueba) {
    // Sin los temas en la dirección, una recarga retoma esta prueba sin preguntar.
    history.replaceState(null, '', location.pathname + location.hash);
    setAMedias(null);
    setRecienEmpezada(true);
    setSesion(s);
  }

  function dejarAMedias() {
    enfocar.current = 'configuracion';
    setAMedias(null);
  }

  function empezar() {
    if (seleccion.length === 0) return;
    if (modo === 'prueba-escrita') {
      const minutos = duracionMinutos(seleccion.length * MINUTOS_POR_PREGUNTA, ajuste);
      const nueva = nuevaSesion('cuestionario', semilla, seleccion, minutos);
      const ls = almacenLocal();
      if (ls) guardarSesion(ls, nueva);
      abrirPrueba(nueva);
      return;
    }
    registrados.current = new Set();
    enfocar.current = 'encabezado';
    setRonda({
      id: `cuestionario-${Date.now()}-${semilla}`,
      semilla,
      preguntas: seleccion,
      estado: ESTADO_INICIAL_PRACTICA,
      respuestas: {},
    });
  }

  function otro() {
    setSemilla(semillaNueva());
    setSesion(null);
    setRonda(null);
    setRecienEmpezada(false);
  }

  async function responder() {
    if (!ronda) return;
    const res = pasoPractica(ronda.estado, { tipo: 'responder' }, ronda.preguntas);
    if (!res.respuesta) return;
    const { preguntaId, opcion, correcta } = res.respuesta;
    enfocar.current = 'retro';
    setRonda({ ...ronda, estado: res.estado, respuestas: { ...ronda.respuestas, [preguntaId]: opcion } });

    // Un intento por pregunta y ronda, aunque llegue un segundo toque.
    if (almacen && !registrados.current.has(preguntaId)) {
      registrados.current.add(preguntaId);
      const p = ronda.preguntas.find((x) => x.id === preguntaId)!;
      const ahora = new Date();
      const duracion = ahora.getTime() - desdeRef.current;
      await almacen.registrarIntentos([
        {
          preguntaId,
          componente: p.componente,
          opcion,
          correcta,
          fecha: fechaColombia(ahora),
          instante: ahora.getTime(),
          modo: 'cuestionario',
          sesion: ronda.id,
          ...(duracionValida(duracion) ? { duracionMs: duracion } : {}),
        },
      ]);
      setPersistente(almacen.persistente);
    }
  }

  function siguiente() {
    if (!ronda) return;
    const res = pasoPractica(ronda.estado, { tipo: 'siguiente' }, ronda.preguntas);
    enfocar.current = res.estado.fase === 'terminada' ? 'resultado' : 'encabezado';
    setRonda({ ...ronda, estado: res.estado });
  }

  if (cargando) return <p class="cargando">Cargando preguntas…</p>;

  if (errorCarga) {
    return (
      <p role="alert" class="error-carga">
        No se pudieron cargar las preguntas. Revisa tu conexión y recarga la página.
      </p>
    );
  }

  const estado = ronda?.estado;
  let contenido: JSX.Element;
  if (sesion) {
    contenido = (
      <FlujoPrueba
        key={sesion.id}
        modo="cuestionario"
        bancos={bancos}
        almacen={almacen}
        sesionInicial={sesion}
        urlPagina={urlPagina}
        componentesConLeccion={componentesConLeccion}
        enfocarAlEmpezar={recienEmpezada}
        onPersistencia={setPersistente}
        onOtra={otro}
      />
    );
  } else if (aMedias) {
    const vencida = aMedias.minutos !== null && Date.now() >= aMedias.inicio + aMedias.minutos * 60_000;
    contenido = (
      <div class="prueba-a-medias">
        <h2>Tienes una prueba a medias</h2>
        <p>
          Respondiste {Object.keys(aMedias.respuestas).length} de {aMedias.preguntas.length} preguntas.{' '}
          {vencida ? 'Ya se acabó su tiempo. ' : aMedias.minutos !== null ? 'Su tiempo sigue corriendo. ' : ''}
          Si practicas otros temas, queda guardada hasta que empieces otra prueba escrita.
        </p>
        <div class="botones-accion">
          <button type="button" onClick={() => abrirPrueba(aMedias)}>
            {vencida ? 'Ver su resultado' : 'Seguir la prueba'}
          </button>
          <button type="button" onClick={dejarAMedias}>
            Practicar estos temas
          </button>
        </div>
      </div>
    );
  } else if (ronda && ronda.estado.fase === 'terminada') {
    const resultado = calificarPrueba(ronda.preguntas, ronda.respuestas, null);
    contenido = (
      <div class="resultado-prueba">
        <h2 tabIndex={-1} ref={resultadoRef}>
          Resultado
        </h2>
        <p>
          {textoAciertos(resultado.correctas, resultado.total)}
        </p>
        <TablasResultado resultado={resultado} componentesConLeccion={componentesConLeccion} />
        <AnalisisErrores
          bancos={bancos}
          preguntas={ronda.preguntas}
          respuestas={ronda.respuestas}
          semilla={ronda.semilla}
          urlPagina={urlPagina}
        />
        <div class="botones-accion">
          <button type="button" onClick={otro}>
            Hacer otro cuestionario
          </button>
        </div>
      </div>
    );
  } else if (ronda && estado && estado.fase !== 'terminada') {
    const pregunta = ronda.preguntas[estado.indice];
    const caso = pregunta.caso
      ? bancos.find((b) => b.componente === pregunta.componente)?.casos[pregunta.caso] ?? null
      : null;
    contenido = (
      <>
        {estado.fase === 'preguntando' && (
          <Cronometro desde={desde} />
        )}
      <VistaPregunta
        key={pregunta.id}
        pregunta={pregunta}
        caso={caso}
        opciones={ordenOpciones(pregunta, ronda.semilla)}
        numero={estado.indice + 1}
        total={ronda.preguntas.length}
        elegida={estado.elegida}
        bloqueada={estado.fase === 'respondida'}
        onElegir={(opcion) =>
          setRonda({ ...ronda, estado: pasoPractica(estado, { tipo: 'elegir', opcion }, ronda.preguntas).estado })
        }
        encabezadoRef={encabezadoRef}
        acciones={
          estado.fase === 'preguntando' ? (
            <div class="botones-accion">
              <button type="button" onClick={() => void responder()} disabled={estado.elegida === null}>
                Responder
              </button>
            </div>
          ) : null
        }
        accionesTrasRetro={
          estado.fase === 'respondida' ? (
            <div class="botones-accion">
              <button type="button" onClick={siguiente}>
                {estado.indice === ronda.preguntas.length - 1 ? 'Ver resultado' : 'Siguiente pregunta'}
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
      </>
    );
  } else {
    contenido = (
      <div class="configuracion-cuestionario" tabIndex={-1} ref={configuracionRef}>
        <fieldset role="radiogroup" aria-labelledby="modo-titulo" class="grupo-opciones">
          <legend id="modo-titulo">Modo</legend>
          {MODOS.map((m) => (
            <div key={m.valor} class="opcion-con-ayuda">
              <label class="casilla">
                <input
                  type="radio"
                  name="modo-cuestionario"
                  value={m.valor}
                  checked={modo === m.valor}
                  onChange={() => setModo(m.valor)}
                  aria-describedby={`ayuda-${m.valor}`}
                />
                {m.texto}
              </label>
              <p id={`ayuda-${m.valor}`} class="ayuda">
                {m.ayuda}
              </p>
            </div>
          ))}
        </fieldset>

        <fieldset class="grupo-opciones">
          <legend>Componentes y ejes</legend>
          <p class="ayuda">
            Marca un componente para incluir todas sus preguntas. Si además marcas algunos de sus
            ejes, solo entran las preguntas de esos ejes.
          </p>
          <p class="formato">{EJES_REFERENCIA.etiqueta}</p>
          {COMPONENTES_PRACTICA.map((c) => {
            const nombre = nombreComponente(c, AREA_ACTIVA);
            const elegidos = ejes[c] ?? [];
            return (
              <fieldset key={c} class="grupo-componente">
                <legend>{nombre}</legend>
                <label class="casilla">
                  <input
                    type="checkbox"
                    checked={componentes.includes(c)}
                    onChange={(e) => alternarComponente(c, (e.target as HTMLInputElement).checked)}
                  />
                  Incluir {nombre}
                </label>
                <ul class="lista-ejes">
                  {EJES_REFERENCIA.porComponente[c].map((eje) => (
                    <li key={eje.id}>
                      <label class="casilla">
                        <input
                          type="checkbox"
                          checked={elegidos.includes(eje.id)}
                          onChange={(e) =>
                            alternarEje(c, eje.id, (e.target as HTMLInputElement).checked)
                          }
                        />
                        {eje.nombre}
                      </label>
                    </li>
                  ))}
                </ul>
              </fieldset>
            );
          })}
          <div class="botones-accion">
            <button type="button" onClick={seleccionarTodo}>
              Seleccionar todo
            </button>
          </div>
        </fieldset>

        <fieldset role="radiogroup" aria-labelledby="numero-titulo" class="grupo-opciones">
          <legend id="numero-titulo">Número de preguntas</legend>
          {CUESTIONARIO.tamanos.map((n) => (
            <label key={n} class="casilla">
              <input
                type="radio"
                name="numero-preguntas"
                value={n}
                checked={cuantas === n}
                onChange={() => setCuantas(n)}
              />
              {n} preguntas
            </label>
          ))}
          <p class="ayuda">Si hay menos preguntas disponibles, el cuestionario usa todas.</p>
        </fieldset>

        {modo === 'prueba-escrita' && seleccion.length > 0 && (
          <SelectorTiempo
            id="tiempo-cuestionario"
            base={seleccion.length * MINUTOS_POR_PREGUNTA}
            ajuste={ajuste}
            onCambio={setAjuste}
          />
        )}

        <p role="status" class="conteo">
          {textoDisponibles(hay)}
        </p>
        <div class="botones-accion">
          <button type="button" onClick={empezar} disabled={seleccion.length === 0}>
            Empezar
          </button>
        </div>
      </div>
    );
  }

  return (
    <div class="cuestionario-contenedor" data-listo="true">
      <AvisoAlmacen persistente={persistente} />
      {contenido}
    </div>
  );
}
