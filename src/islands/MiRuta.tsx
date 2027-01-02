import { useEffect, useMemo, useRef, useState } from 'preact/hooks';
import type { JSX } from 'preact';
import { cargarTarjetas, type BancoComponente, type LeccionPublica } from '../lib/banco';
import { COMPONENTES_PRACTICA, type ComponentePractica } from '../lib/esquemas';
import { nombreComponente } from '../lib/nombres';
import {
  obtenerProgreso,
  type AlmacenProgreso,
  type Intento,
  type ResultadoDiagnostico,
} from '../lib/progreso';
import { tarjetasPendientes } from '../lib/repaso';
import { calcularDominio, calcularDominioPorEje, porcentajeDiagnostico } from '../lib/dominio';
import { sugerirPlan, textoCuentaRegresiva, type EjePorRepasar } from '../lib/plan';
import { calcularRitmo, textoRitmo } from '../lib/ritmo';
import { fechaColombia } from '../lib/fechas';
import { leccionDeFalladas } from '../lib/lecciones';
import { calcularMemoria, memoriaDe } from '../lib/memoria';
import { contarErrores } from '../lib/ronda';
import { textoPorCorregir } from '../lib/textos';
import { DURACION_MAXIMA_MS } from '../lib/tiempo';
import { formatearNumero } from '../lib/numeros';
import { enlace } from '../lib/rutas';
import type { Paquete } from '../motor/paquete';
import { PAQUETE } from '@concurso/paquete';
import { SeccionEmpleo } from '@concurso/islas/SeccionEmpleo';
import { SeccionTramites } from '@concurso/islas/SeccionTramites';
import {
  AREA_ACTIVA,
  DOMINIO,
  EJES_REFERENCIA,
  MINUTOS_POR_PREGUNTA,
  NUEVAS_POR_DIA,
  UMBRAL_REPASO_EJE,
} from '@concurso/entrenamiento';
import { AvisoAlmacen } from './partes/AvisoAlmacen';
import { EnlaceLeccion } from './partes/EnlaceLeccion';
import { almacenLocal, cargarBancos } from './Prueba';
import { borrarSesiones } from '../lib/sesion-prueba';
import { crearRespaldo, leerRespaldo, restaurarLocal } from '../lib/respaldo-progreso';

const RUTA_CALCULO_RAPIDO = '/entrenar/calculo-rapido/';

const ERRORES_RESPALDO = {
  'no-es-respaldo': 'Ese archivo no es una copia de tu progreso. Busca el que descargaste con «Guardar una copia».',
  'otro-concurso': 'Esa copia es de otro concurso. Cárgala en el sitio de ese concurso.',
  version: 'Esa copia se hizo con una versión más nueva del sitio. Recarga la página e inténtalo de nuevo.',
} as const;

interface Carga {
  almacen: AlmacenProgreso;
  bancos: readonly BancoComponente[];
  /** Las preguntas no cargaron: no se sabe el avance de cada eje. */
  sinBancos: boolean;
  ejesDePregunta: ReadonlyMap<string, readonly string[]>;
  idsTarjetas: readonly string[];
  hoy: string;
}

/** Las rutas de las acciones no llevan el prefijo `base` y pueden traer una consulta. */
function enlaceDeAccion(ruta: string): string {
  const [camino, consulta] = ruta.split('?');
  return enlace(camino) + (consulta ? `?${consulta}` : '');
}

/** Isla de "Mi ruta": plan del día, dominio por componente y por eje, trámites y borrado del progreso. */
export function MiRuta(): JSX.Element {
  const [carga, setCarga] = useState<Carga | null>(null);
  const [errorCarga, setErrorCarga] = useState(false);
  const [persistente, setPersistente] = useState(true);
  const [intentos, setIntentos] = useState<readonly Intento[]>([]);
  const [diagnosticos, setDiagnosticos] = useState<readonly ResultadoDiagnostico[]>([]);
  const [pendientes, setPendientes] = useState(0);
  const [confirmando, setConfirmando] = useState(false);
  const [borrando, setBorrando] = useState(false);
  const [mensaje, setMensaje] = useState('');
  // Una copia puede traer el empleo elegido: al cargarla, su sección se monta de nuevo y lo lee.
  const [copias, setCopias] = useState(0);
  const confirmarRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    let cancelado = false;
    Promise.all([obtenerProgreso(), cargarBancos().catch(() => null), cargarTarjetas().catch(() => null)])
      .then(([almacen, bancos, tarjetas]) => {
        if (cancelado) return;
        const ejesDePregunta = new Map<string, readonly string[]>();
        for (const b of bancos ?? []) for (const p of b.preguntas) ejesDePregunta.set(p.id, p.ejes);
        const idsTarjetas = (tarjetas ?? []).map((t) => t.id);
        const ahora = new Date();
        setCarga({
          almacen,
          bancos: bancos ?? [],
          sinBancos: bancos === null,
          ejesDePregunta,
          idsTarjetas,
          hoy: fechaColombia(ahora),
        });
        setIntentos(almacen.intentos());
        setDiagnosticos(almacen.diagnosticos());
        setPendientes(
          tarjetasPendientes(idsTarjetas, almacen.tarjetas(), ahora, NUEVAS_POR_DIA).length
        );
        setPersistente(almacen.persistente);
      })
      .catch(() => {
        if (!cancelado) setErrorCarga(true);
      });
    return () => {
      cancelado = true;
    };
  }, []);

  useEffect(() => {
    if (confirmando) confirmarRef.current?.focus();
  }, [confirmando]);

  const dominio = useMemo(() => calcularDominio(intentos), [intentos]);
  const diagnostico = useMemo(
    () => porcentajeDiagnostico(intentos, diagnosticos),
    [intentos, diagnosticos]
  );
  const ritmo = useMemo(() => calcularRitmo(intentos), [intentos]);
  const memoria = useMemo(() => (carga ? calcularMemoria(intentos, carga.hoy) : null), [intentos, carga]);
  const errores = useMemo(() => {
    if (!carga || !memoria) return 0;
    const cuenta = contarErrores(carga.bancos, memoria);
    return COMPONENTES_PRACTICA.reduce((n, c) => n + cuenta[c], 0);
  }, [memoria, carga]);
  const dominioPorEje = useMemo(
    () => (carga ? calcularDominioPorEje(intentos, carga.ejesDePregunta) : {}),
    [intentos, carga]
  );
  const { ejesPorRepasar, ejesConDatos } = useMemo(() => {
    const lista: (EjePorRepasar & {
      porcentaje: number;
      aciertos: number;
      preguntas: number;
      leccion: LeccionPublica | null;
    })[] = [];
    let conDatos = 0;
    if (!carga || !memoria) return { ejesPorRepasar: lista, ejesConDatos: conDatos };
    const umbral = Math.round(UMBRAL_REPASO_EJE * 100);
    for (const c of COMPONENTES_PRACTICA) {
      const falladas = (carga.bancos.find((b) => b.componente === c)?.preguntas ?? []).filter(
        (p) => memoriaDe(memoria, p.id).estado === 'fallada'
      );
      for (const eje of EJES_REFERENCIA.porComponente[c]) {
        const d = dominioPorEje[`${c}/${eje.id}`];
        if (d.estado !== 'con-datos') continue;
        conDatos++;
        if (d.porcentaje < umbral) {
          const { porcentaje, aciertos, preguntas } = d;
          const leccion = leccionDeFalladas(falladas.filter((p) => p.ejes.includes(eje.id)));
          lista.push({ componente: c, id: eje.id, nombre: eje.nombre, porcentaje, aciertos, preguntas, leccion });
        }
      }
    }
    lista.sort((a, b) => a.porcentaje - b.porcentaje);
    return { ejesPorRepasar: lista, ejesConDatos: conDatos };
  }, [dominioPorEje, carga, memoria]);

  function guardarCopia() {
    if (!carga) return;
    const texto = crearRespaldo(carga.almacen, almacenLocal(), new Date());
    const url = URL.createObjectURL(new Blob([texto], { type: 'application/json' }));
    const descarga = document.createElement('a');
    descarga.href = url;
    descarga.download = `progreso-${PAQUETE.almacen.prefijoClaves}-${carga.hoy}.json`;
    descarga.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    setMensaje('Se descargó una copia de tu progreso. Pásala a tu otro dispositivo y cárgala allí.');
  }

  async function cargarCopia(entrada: HTMLInputElement) {
    const archivo = entrada.files?.[0];
    if (!carga || !archivo) return;
    const leido = await archivo.text().then(leerRespaldo, () => ({ ok: false, motivo: 'no-es-respaldo' }) as const);
    // Vacía el campo para poder elegir otra vez el mismo archivo.
    entrada.value = '';
    if (!leido.ok) {
      setMensaje(ERRORES_RESPALDO[leido.motivo]);
      return;
    }
    const antes = carga.almacen.intentos().length;
    await carga.almacen.combinar(leido.datos);
    restaurarLocal(almacenLocal(), leido.datos.local);
    setIntentos(carga.almacen.intentos());
    setDiagnosticos(carga.almacen.diagnosticos());
    setPendientes(
      tarjetasPendientes(carga.idsTarjetas, carga.almacen.tarjetas(), new Date(), NUEVAS_POR_DIA).length
    );
    setPersistente(carga.almacen.persistente);
    setCopias((n) => n + 1);
    const nuevas = carga.almacen.intentos().length - antes;
    setMensaje(`Copia cargada: ${nuevas} ${nuevas === 1 ? 'respuesta nueva' : 'respuestas nuevas'}. Lo que ya tenías aquí se conserva.`);
  }

  async function borrar() {
    if (!carga || borrando) return;
    setBorrando(true);
    try {
      await carga.almacen.borrarTodo();
      const ls = almacenLocal();
      if (ls) borrarSesiones(ls);
      setIntentos([]);
      setDiagnosticos([]);
      setPendientes(
        tarjetasPendientes(carga.idsTarjetas, {}, new Date(), NUEVAS_POR_DIA).length
      );
      setPersistente(carga.almacen.persistente);
      setConfirmando(false);
      setMensaje('Tu progreso se borró de este navegador.');
    } finally {
      setBorrando(false);
    }
  }

  if (errorCarga) {
    return (
      <p role="alert" class="error-carga">
        No se pudo leer tu progreso. Recarga la página.
      </p>
    );
  }
  if (!carga) return <p class="cargando">Cargando tu ruta…</p>;

  const acciones = sugerirPlan({
    dominio,
    tarjetasPendientes: pendientes,
    hizoDiagnostico: diagnosticos.length > 0 || intentos.some((i) => i.modo === 'diagnostico'),
    ultimoSimulacro: intentos
      .filter((i) => i.modo === 'simulacro')
      .reduce<string | null>((max, i) => (max === null || i.fecha > max ? i.fecha : max), null),
    hoyISO: carga.hoy,
    ejeARepasar: ejesPorRepasar[0] ?? null,
    diagnostico,
    ritmo,
    meta: MINUTOS_POR_PREGUNTA,
    calculoRapido: PAQUETE.json.capacidades.calculoRapido,
  });
  const { titulo, pesoEscrita, examenEstimadoInicio }: Paquete['prueba'] = PAQUETE.prueba;
  const peso = pesoEscrita === null ? null : Math.round(pesoEscrita * 100);
  const tituloDominio = `${titulo ?? 'Prueba eliminatoria'}${peso === null ? '' : ` (${peso} %)`}`;

  return (
    <div class="mi-ruta" data-listo="true">
      <AvisoAlmacen persistente={persistente} />

      <section aria-labelledby="mr-hoy">
        <h2 id="mr-hoy">Hoy</h2>
        <ul class="acciones-hoy">
          {errores > 0 && (
            <li>
              <a href={enlace('/entrenar/errores/')}>{textoPorCorregir(errores)}</a>
            </li>
          )}
          {acciones.map((a) => (
            <li key={a.tipo}>
              <a href={enlaceDeAccion(a.ruta)}>{a.texto}</a>
            </li>
          ))}
        </ul>
        {/* El modo queda a la vista en el celular, antes de todo lo demás; si el plan ya lo sugiere, no se repite. */}
        {PAQUETE.json.capacidades.calculoRapido && !acciones.some((a) => a.ruta === RUTA_CALCULO_RAPIDO) && (
          <p class="otro-modo">
            Para ganar agilidad en razonamiento cuantitativo:{' '}
            <a href={enlace(RUTA_CALCULO_RAPIDO)}>Cálculo rápido</a>, rondas de 10 ejercicios con reloj.
          </p>
        )}
        {examenEstimadoInicio !== null && (
          <p class="cuenta-regresiva">{textoCuentaRegresiva(carga.hoy, examenEstimadoInicio)}</p>
        )}
      </section>

      <SeccionEmpleo key={copias} dominioPorEje={carga.sinBancos ? null : dominioPorEje} />

      <section aria-labelledby="mr-dominio">
        <h2 id="mr-dominio">{tituloDominio}</h2>
        <ul class="lista-dominio">
          {COMPONENTES_PRACTICA.map((c: ComponentePractica) => {
            const d = dominio[c];
            const diag = diagnostico[c];
            return (
              <li key={c}>
                <a href={enlace(`/entrenar/practica/${c}/`)}>{nombreComponente(c, AREA_ACTIVA)}</a>{' '}
                <span class="valor-dominio">
                  {d.estado === 'con-datos'
                    ? `${formatearNumero(d.porcentaje)} %`
                    : `Sin datos todavía (${d.preguntas} de ${DOMINIO.minimo} preguntas)${
                        diag === undefined ? '' : ` · diagnóstico: ${formatearNumero(diag)} %`
                      }`}
                </span>
                <div class="barra-dominio" aria-hidden="true">
                  <span style={{ width: `${d.estado === 'con-datos' ? d.porcentaje : 0}%` }} />
                </div>
              </li>
            );
          })}
        </ul>
        <p class="ayuda">
          El dominio es el porcentaje de aciertos en tus últimas {DOMINIO.ventana} preguntas
          distintas de cada componente; si repites una pregunta, cuenta tu respuesta más reciente.
          Se muestra desde {DOMINIO.minimo} preguntas.
        </p>

        <h3 id="mr-ritmo">Ritmo</h3>
        <ul aria-labelledby="mr-ritmo" class="lista-ritmo">
          {COMPONENTES_PRACTICA.map((c) => (
            <li key={c}>{textoRitmo(nombreComponente(c, AREA_ACTIVA), ritmo[c], MINUTOS_POR_PREGUNTA)}</li>
          ))}
        </ul>
        <p class="ayuda">
          El ritmo es el promedio de minutos por pregunta en tus últimas {DOMINIO.ventana} respuestas
          con tiempo medido; se muestra desde {DOMINIO.minimo}. Las que tardaron más de{' '}
          {formatearNumero(DURACION_MAXIMA_MS / 60_000)} minutos no cuentan.
        </p>

        <h3 id="mr-ejes">Ejes por repasar</h3>
        {ejesPorRepasar.length === 0 ? (
          <p>
            {ejesConDatos === 0
              ? 'Responde más preguntas para ver aquí qué ejes conviene repasar.'
              : 'Ningún eje con datos está por debajo de 2/3 de aciertos.'}
          </p>
        ) : (
          <>
            <p class="ayuda">Los que tienen menos de 2/3 de aciertos en tus respuestas más recientes.</p>
            <ul aria-labelledby="mr-ejes" class="lista-ejes-repasar">
              {ejesPorRepasar.map((e) => (
                <li key={`${e.componente}/${e.id}`}>
                  <a href={`${enlace('/entrenar/cuestionario/')}?componente=${e.componente}&eje=${e.id}`}>
                    {e.nombre}
                  </a>
                  : {e.aciertos} de {e.preguntas}{' '}
                  <span class="valor-dominio">({nombreComponente(e.componente, AREA_ACTIVA)})</span>
                  <EnlaceLeccion leccion={e.leccion} />
                </li>
              ))}
            </ul>
          </>
        )}
      </section>

      <SeccionTramites />

      <section aria-labelledby="mr-progreso">
        <h2 id="mr-progreso">Tu progreso en este dispositivo</h2>
        <p>Tus respuestas y repasos se guardan solo en este navegador; no se envían a ningún servidor.</p>
        <p>
          Para seguir en otro dispositivo, guarda una copia aquí y cárgala allá. También te sirve por si borras los datos
          del navegador.
        </p>
        <div class="botones-accion">
          <button type="button" onClick={guardarCopia}>
            Guardar una copia
          </button>
        </div>
        <div class="campo">
          <label for="mr-copia">Cargar una copia</label>
          <input
            id="mr-copia"
            class="archivo-copia"
            type="file"
            accept=".json,application/json"
            onChange={(e) => void cargarCopia(e.currentTarget)}
          />
        </div>
        <div class="botones-accion">
          {!confirmando ? (
            <button type="button" onClick={() => { setMensaje(''); setConfirmando(true); }}>
              Borrar mi progreso
            </button>
          ) : (
            <>
              <p>Esto borra tus respuestas y repasos de este navegador. No se puede deshacer.</p>
              <button type="button" ref={confirmarRef} onClick={() => void borrar()} disabled={borrando}>
                Sí, borrar
              </button>
              <button type="button" onClick={() => setConfirmando(false)}>
                Cancelar
              </button>
            </>
          )}
        </div>
        <p role="status">{mensaje}</p>
      </section>
    </div>
  );
}
