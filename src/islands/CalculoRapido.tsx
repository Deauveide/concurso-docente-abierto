import { useEffect, useRef, useState } from 'preact/hooks';
import type { JSX } from 'preact';
import { PAQUETE } from '@concurso/paquete';
import {
  METAS_CALCULO,
  generarRonda,
  guardarRonda,
  leerProgresoCalculo,
  claveCalculo,
  motivoDeNivel,
  segundosDeRonda,
  type Ejercicio,
  type NivelCalculo,
  type ResultadoRonda,
} from '../lib/calculo-rapido';
import { crearAzar, semillaNueva } from '../lib/azar';
import { fechaColombia } from '../lib/fechas';
import { enlace } from '../lib/rutas';
import { AvisoAlmacen } from './partes/AvisoAlmacen';
import { Cronometro } from './partes/Cronometro';

const CUANTOS = 10;


/** El almacén del navegador, o null si está bloqueado (modo privado, política del navegador). */
function abrirAlmacen(): Storage | null {
  try {
    return window.localStorage;
  } catch {
    return null;
  }
}

/** Verdadero si se puede escribir: un `setItem` que lanza (modo privado, cuota) significa que no se guarda. */
function sePuedeGuardar(almacen: Storage | null): boolean {
  if (!almacen) return false;
  const sonda = `${claveCalculo(PAQUETE.almacen.prefijoClaves)}:sonda`;
  try {
    almacen.setItem(sonda, '1');
    almacen.removeItem(sonda);
    return true;
  } catch {
    return false;
  }
}

export function CalculoRapido(): JSX.Element {
  const [almacen, setAlmacen] = useState<Storage | null>(null);
  const [persistente, setPersistente] = useState(true);
  const [nivel, setNivel] = useState<NivelCalculo>(1);
  const [listo, setListo] = useState(false);
  const [ronda, setRonda] = useState<Ejercicio[]>([]);
  const [fase, setFase] = useState<'inicio' | 'ejercicio' | 'retro' | 'fin'>('inicio');
  const [indice, setIndice] = useState(0);
  const [elegida, setElegida] = useState<string | null>(null);
  const [aciertos, setAciertos] = useState(0);
  const [tiempos, setTiempos] = useState<number[]>([]);
  const [inicioRonda, setInicioRonda] = useState(() => Date.now());
  const [desde, setDesde] = useState(() => Date.now());
  const [resultado, setResultado] = useState<ResultadoRonda | null>(null);

  const retroRef = useRef<HTMLDivElement>(null);
  const encabezadoRef = useRef<HTMLHeadingElement>(null);
  const enfocarRetro = useRef(false);
  const enfocarEncabezado = useRef(false);
  const empezarRef = useRef<HTMLButtonElement>(null);
  const enfocarEmpezar = useRef(false);

  // La primera ronda se genera al hidratar, no en el clic: el módulo y `Intl` tardan en frío.
  useEffect(() => {
    const ls = abrirAlmacen();
    const progreso = leerProgresoCalculo(ls, PAQUETE.almacen.prefijoClaves);
    setAlmacen(ls);
    setPersistente(sePuedeGuardar(ls));
    setNivel(progreso.nivel);
    setRonda(generarRonda(progreso.nivel, crearAzar(semillaNueva()), CUANTOS));
    setListo(true);
  }, []);

  useEffect(() => {
    if (enfocarRetro.current && retroRef.current) {
      enfocarRetro.current = false;
      retroRef.current.focus();
    }
    if (enfocarEncabezado.current && encabezadoRef.current) {
      enfocarEncabezado.current = false;
      encabezadoRef.current.focus();
    }
    if (enfocarEmpezar.current && empezarRef.current) {
      enfocarEmpezar.current = false;
      empezarRef.current.focus();
    }
  });

  function empezar() {
    const ahora = Date.now();
    setInicioRonda(ahora);
    setDesde(ahora);
    setIndice(0);
    setElegida(null);
    setAciertos(0);
    setTiempos([]);
    setResultado(null);
    enfocarEncabezado.current = true;
    setFase('ejercicio');
  }

  function elegir(id: string) {
    if (fase !== 'ejercicio') return;
    const ejercicio = ronda[indice];
    const ms = Math.max(0, Date.now() - desde);
    setElegida(id);
    setTiempos([...tiempos, ms]);
    if (id === ejercicio.clave) setAciertos(aciertos + 1);
    enfocarRetro.current = true;
    setFase('retro');
  }

  function siguiente() {
    if (indice < ronda.length - 1) {
      setIndice(indice + 1);
      setElegida(null);
      setDesde(Date.now());
      enfocarEncabezado.current = true;
      setFase('ejercicio');
      return;
    }
    const msPromedio = tiempos.reduce((a, b) => a + b, 0) / tiempos.length;
    const guardado = guardarRonda(almacen, PAQUETE.almacen.prefijoClaves, {
      fecha: fechaColombia(new Date()),
      nivel,
      aciertos,
      total: ronda.length,
      msPromedio,
    });
    setResultado({ aciertos, total: ronda.length, msPromedio, nivelJugado: nivel, nivelNuevo: guardado.nivel });
    setNivel(guardado.nivel);
    // El botón que tenía el foco desaparece: sin esto el foco cae al body.
    enfocarEncabezado.current = true;
    setFase('fin');
  }

  function otraRonda() {
    setRonda(generarRonda(nivel, crearAzar(semillaNueva()), CUANTOS));
    enfocarEmpezar.current = true;
    setFase('inicio');
    setElegida(null);
    setResultado(null);
  }

  if (!listo) return <p class="cargando">Preparando la ronda…</p>;

  if (fase === 'inicio') {
    return (
      <div class="calculo-contenedor" data-listo="true">
        <AvisoAlmacen persistente={persistente} />
        <p>
          Nivel {nivel} <span class="valor-dominio">· meta: {METAS_CALCULO[nivel]} s por ejercicio</span>
        </p>
        <div class="botones-accion">
          <button type="button" onClick={empezar} ref={empezarRef}>
            Empezar ronda de {CUANTOS}
          </button>
        </div>
      </div>
    );
  }

  if (fase === 'fin' && resultado) {
    return (
      <div class="calculo-contenedor" data-listo="true">
        <AvisoAlmacen persistente={persistente} />
        <h2 tabIndex={-1} ref={encabezadoRef}>Resultado de la ronda</h2>
        <p>
          Aciertos: {resultado.aciertos} de {resultado.total}.
        </p>
        <p>
          Ritmo: {segundosDeRonda(resultado.msPromedio, METAS_CALCULO[resultado.nivelJugado])} s por ejercicio, frente a
          la meta de {METAS_CALCULO[resultado.nivelJugado]} s.
        </p>
        <p role="status" class="calculo-nivel">
          {motivoDeNivel(resultado)}
        </p>
        <div class="botones-accion">
          <button type="button" onClick={otraRonda}>
            Otra ronda
          </button>
          <a href={enlace('/entrenar/')} class="boton-enlace">
            Volver a Mi ruta
          </a>
        </div>
      </div>
    );
  }

  const ejercicio = ronda[indice];
  const respondida = fase === 'retro';
  const acerto = respondida && elegida === ejercicio.clave;
  const textoClave = ejercicio.opciones.find((o) => o.id === ejercicio.clave)?.texto ?? '';
  return (
    <div class="calculo-contenedor" data-listo="true">
      <AvisoAlmacen persistente={persistente} />
      <Cronometro desde={inicioRonda} />
      <article>
        <h2 tabIndex={-1} ref={encabezadoRef}>
          Ejercicio {indice + 1} de {ronda.length}
        </h2>
        <p class="enunciado">{ejercicio.enunciado}</p>
        <div class="calculo-opciones" role="group" aria-label="Opciones de respuesta">
          {ejercicio.opciones.map((o) => (
            <button
              key={o.id}
              type="button"
              class={`calculo-opcion${respondida && o.id === elegida ? ' marcada' : ''}`}
              disabled={respondida}
              onClick={() => elegir(o.id)}
            >
              <strong>{o.id})</strong> {o.texto}
              {respondida && o.id === elegida ? ' (tu respuesta)' : ''}
            </button>
          ))}
        </div>
        {respondida && (
          <div aria-live="polite" tabIndex={-1} ref={retroRef} class="retroalimentacion">
            <p class={acerto ? 'retro-acierto' : 'retro-error'}>
              {acerto ? '¡Correcto!' : `Incorrecto. La respuesta correcta es la ${ejercicio.clave}: ${textoClave}.`}
            </p>
            <p>{ejercicio.explicacion}</p>
          </div>
        )}
        {respondida && (
          <div class="botones-accion">
            <button type="button" onClick={siguiente}>
              {indice === ronda.length - 1 ? 'Ver resultado' : 'Siguiente'}
            </button>
          </div>
        )}
      </article>
    </div>
  );
}
