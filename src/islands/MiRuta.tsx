import { useEffect, useMemo, useRef, useState } from 'preact/hooks';
import type { JSX } from 'preact';
import { cargarTarjetas } from '../lib/banco';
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
import { rangoAntecedentes } from '../lib/antecedentes';
import { CLAVE_PERFIL, cargarPerfil } from '../lib/perfil-almacen';
import { fechaColombia } from '../lib/fechas';
import { formatearNumero } from '../lib/numeros';
import { enlace } from '../lib/rutas';
import { CONCURSO } from '../config/concurso';
import {
  AREA_ACTIVA,
  DOMINIO,
  EJES_REFERENCIA,
  NUEVAS_POR_DIA,
  UMBRAL_REPASO_EJE,
} from '../config/entrenamiento';
import { AvisoAlmacen } from './partes/AvisoAlmacen';
import { almacenLocal, cargarBancos } from './Prueba';
import { borrarSesiones } from '../lib/sesion-prueba';

interface Carga {
  almacen: AlmacenProgreso;
  ejesDePregunta: ReadonlyMap<string, readonly string[]>;
  idsTarjetas: readonly string[];
  hoy: string;
  rangoAntecedentes: { minimo: number; maximo: number } | null;
}

/** Las rutas de las acciones no llevan el prefijo `base` y pueden traer una consulta. */
function enlaceDeAccion(ruta: string): string {
  const [camino, consulta] = ruta.split('?');
  return enlace(camino) + (consulta ? `?${consulta}` : '');
}

function leerRangoAntecedentes(): { minimo: number; maximo: number } | null {
  try {
    if (window.localStorage.getItem(CLAVE_PERFIL) === null) return null;
    const { minimo, maximo } = rangoAntecedentes(cargarPerfil(window.localStorage));
    return { minimo: minimo.total, maximo: maximo.total };
  } catch {
    return null;
  }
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
          ejesDePregunta,
          idsTarjetas,
          hoy: fechaColombia(ahora),
          rangoAntecedentes: leerRangoAntecedentes(),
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
  const ejesPorRepasar = useMemo<(EjePorRepasar & { porcentaje: number })[]>(() => {
    if (!carga) return [];
    const porEje = calcularDominioPorEje(intentos, carga.ejesDePregunta);
    const umbral = Math.round(UMBRAL_REPASO_EJE * 100);
    const lista: (EjePorRepasar & { porcentaje: number })[] = [];
    for (const c of COMPONENTES_PRACTICA) {
      for (const eje of EJES_REFERENCIA.porComponente[c]) {
        const d = porEje[`${c}/${eje.id}`];
        if (d.estado === 'con-datos' && d.porcentaje < umbral) {
          lista.push({ componente: c, id: eje.id, nombre: eje.nombre, porcentaje: d.porcentaje });
        }
      }
    }
    return lista.sort((a, b) => a.porcentaje - b.porcentaje);
  }, [intentos, carga]);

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
  });
  const peso = Math.round(CONCURSO.ponderacionDocente.aptitudes * 100);
  const umbralPct = Math.round(UMBRAL_REPASO_EJE * 100);

  return (
    <div class="mi-ruta" data-listo="true">
      <AvisoAlmacen persistente={persistente} />

      <section aria-labelledby="mr-hoy">
        <h2 id="mr-hoy">Hoy</h2>
        <ul class="acciones-hoy">
          {acciones.map((a) => (
            <li key={a.tipo}>
              <a href={enlaceDeAccion(a.ruta)}>{a.texto}</a>
            </li>
          ))}
        </ul>
        <p class="cuenta-regresiva">
          {textoCuentaRegresiva(carga.hoy, CONCURSO.examenEstimadoInicio)}
        </p>
      </section>

      <section aria-labelledby="mr-dominio">
        <h2 id="mr-dominio">Prueba eliminatoria ({peso} %)</h2>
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

        <h3 id="mr-ejes">Ejes por repasar</h3>
        {ejesPorRepasar.length === 0 ? (
          <p>Ningún eje por debajo de 2/3 de aciertos, o aún no hay datos suficientes.</p>
        ) : (
          <ul aria-labelledby="mr-ejes" class="lista-ejes-repasar">
            {ejesPorRepasar.map((e) => (
              <li key={`${e.componente}/${e.id}`}>
                <a href={`${enlace('/entrenar/cuestionario/')}?componente=${e.componente}&eje=${e.id}`}>
                  {e.nombre}
                </a>{' '}
                <span class="valor-dominio">
                  ({nombreComponente(e.componente, AREA_ACTIVA)}: {e.porcentaje} %, menos de {umbralPct} %)
                </span>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section aria-labelledby="mr-tramites">
        <h2 id="mr-tramites">Trámites</h2>
        <ul>
          <li>
            <a href={enlace('/ruta/')}>La ruta del concurso</a>
          </li>
          <li>
            <a href={enlace('/entidades/')}>Comparador de entidades</a>
          </li>
          <li>
            <a href={enlace('/herramientas/antecedentes/')}>Calculadora de antecedentes</a>
          </li>
        </ul>
        {carga.rangoAntecedentes && (
          <p>
            Antecedentes: entre {formatearNumero(carga.rangoAntecedentes.minimo)} y{' '}
            {formatearNumero(carga.rangoAntecedentes.maximo)} de 100 según tu calculadora.
          </p>
        )}
      </section>

      <section aria-labelledby="mr-progreso">
        <h2 id="mr-progreso">Tu progreso en este dispositivo</h2>
        <p>Tus respuestas y repasos se guardan solo en este navegador; no se envían a ningún servidor.</p>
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
