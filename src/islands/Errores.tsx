import { useEffect, useRef, useState } from 'preact/hooks';
import type { JSX } from 'preact';
import { AREA_ACTIVA } from '@concurso/entrenamiento';
import { semillaNueva } from '../lib/azar';
import type { BancoComponente, PreguntaPublica } from '../lib/banco';
import { COMPONENTES_PRACTICA, type ComponentePractica } from '../lib/esquemas';
import { fechaColombia } from '../lib/fechas';
import { calcularMemoria, memoriaDe } from '../lib/memoria';
import { nombreComponente } from '../lib/nombres';
import { obtenerProgreso, type AlmacenProgreso } from '../lib/progreso';
import { armarRondaDeErrores, contarErrores } from '../lib/ronda';
import { borrarRonda, cargarRonda, nuevaRonda, type RondaGuardada } from '../lib/ronda-guardada';
import { textoPorCorregir } from '../lib/textos';
import { AvisoAlmacen } from './partes/AvisoAlmacen';
import { RondaPreguntas } from './partes/RondaPreguntas';
import { almacenLocal, cargarBancos } from './Prueba';

interface RondaActual {
  ronda: RondaGuardada;
  preguntas: PreguntaPublica[];
  retomada: boolean;
}

/** «Mis errores»: cuántas preguntas falladas hay por componente y una ronda para corregirlas. */
export function Errores({ urlPagina }: { urlPagina: string }): JSX.Element {
  const [bancos, setBancos] = useState<readonly BancoComponente[] | null>(null);
  const [progreso, setProgreso] = useState<AlmacenProgreso | null>(null);
  const [errorCarga, setErrorCarga] = useState(false);
  const [persistente, setPersistente] = useState(true);
  const [actual, setActual] = useState<RondaActual | null>(null);
  const listaRef = useRef<HTMLHeadingElement>(null);
  const enfocarLista = useRef(false);

  useEffect(() => {
    let cancelado = false;
    Promise.all([cargarBancos(), obtenerProgreso()])
      .then(([bs, prog]) => {
        if (cancelado) return;
        setBancos(bs);
        setProgreso(prog);
        setPersistente(prog.persistente);
        const porId = new Map(bs.flatMap((b) => b.preguntas.map((p) => [p.id, p] as const)));
        const memoria = calcularMemoria(prog.intentos(), fechaColombia(new Date()));
        const ls = almacenLocal();
        // Una sin responder que ya se acertó en otra parte no tiene nada que corregir.
        const guardada = ls
          ? cargarRonda(
              ls,
              'errores',
              (id, respondida) => porId.has(id) && (respondida || memoriaDe(memoria, id).estado === 'fallada')
            )
          : null;
        if (guardada) {
          setActual({ ronda: guardada, preguntas: guardada.preguntas.map((id) => porId.get(id)!), retomada: true });
        }
      })
      .catch(() => {
        if (!cancelado) setErrorCarga(true);
      });
    return () => {
      cancelado = true;
    };
  }, []);

  useEffect(() => {
    if (actual || !enfocarLista.current) return;
    enfocarLista.current = false;
    listaRef.current?.focus();
  }, [actual]);

  function empezar(preguntas: PreguntaPublica[]) {
    setActual({ ronda: nuevaRonda(preguntas, semillaNueva(), preguntas.length, null), preguntas, retomada: false });
  }

  function volver() {
    const ls = almacenLocal();
    if (ls) borrarRonda(ls, 'errores');
    enfocarLista.current = true;
    setActual(null);
  }

  if (errorCarga) {
    return (
      <p role="alert" class="error-carga">
        No se pudieron cargar las preguntas. Revisa tu conexión y recarga la página.
      </p>
    );
  }
  if (!bancos || !progreso) return <p class="cargando">Cargando tus errores…</p>;

  if (actual) {
    return (
      <div class="practica-contenedor errores-contenedor" data-listo="true">
        <AvisoAlmacen persistente={persistente} />
        <RondaPreguntas
          key={actual.ronda.id}
          cual="errores"
          ronda={actual.ronda}
          preguntas={actual.preguntas}
          retomada={actual.retomada}
          bancos={bancos}
          progreso={progreso}
          urlPagina={urlPagina}
          enfocarAlEmpezar={!actual.retomada}
          onPersistencia={setPersistente}
          onCorregir={empezar}
          onOtra={volver}
        />
      </div>
    );
  }

  const memoria = calcularMemoria(progreso.intentos(), fechaColombia(new Date()));
  const cuenta = contarErrores(bancos, memoria);
  const conErrores = COMPONENTES_PRACTICA.filter((c) => cuenta[c] > 0);
  const total = conErrores.reduce((n, c) => n + cuenta[c], 0);
  const corregir = (componente: ComponentePractica | null) => empezar(armarRondaDeErrores(bancos, memoria, componente));

  return (
    <div class="practica-contenedor errores-contenedor" data-listo="true">
      <AvisoAlmacen persistente={persistente} />
      <h2 tabIndex={-1} ref={listaRef}>
        {total === 0 ? 'Nada por corregir' : textoPorCorregir(total)}
      </h2>
      {total === 0 ? (
        <p>No tienes errores pendientes. Los que falles en cualquier modo aparecerán aquí.</p>
      ) : (
        <>
          <p>Cuando aciertas una, sale de esta lista y vuelve más adelante en tus rondas de práctica.</p>
          {conErrores.length > 1 && (
            <div class="botones-accion">
              <button type="button" onClick={() => corregir(null)}>
                Corregir las {total}
              </button>
            </div>
          )}
          <ul class="lista-por-corregir" aria-label="Errores por componente">
            {conErrores.map((c) => (
              <li key={c}>
                <span id={`errores-${c}`}>
                  <strong>{nombreComponente(c, AREA_ACTIVA)}</strong>: {cuenta[c]}{' '}
                  {cuenta[c] === 1 ? 'pregunta' : 'preguntas'}
                </span>
                <button
                  type="button"
                  class="boton-secundario"
                  aria-describedby={`errores-${c}`}
                  onClick={() => corregir(c)}
                >
                  {cuenta[c] === 1 ? 'Corregir esta pregunta' : `Corregir estas ${cuenta[c]}`}
                </button>
              </li>
            ))}
          </ul>
        </>
      )}
    </div>
  );
}
