import { useEffect, useRef, useState } from 'preact/hooks';
import type { JSX } from 'preact';
import { PAQUETE } from '@concurso/paquete';
import {
  METAS_CALCULO,
  generarRonda,
  guardarRonda,
  leerProgresoCalculo,
  claveCalculo,
  type Ejercicio,
  type NivelCalculo,
} from '../lib/calculo-rapido';
import { crearAzar, semillaNueva } from '../lib/azar';
import { fechaColombia } from '../lib/fechas';
import { formatearNumero } from '../lib/numeros';
import { enlace } from '../lib/rutas';
import { AvisoAlmacen } from './partes/AvisoAlmacen';
import { Cronometro } from './partes/Cronometro';

const CUANTOS = 10;

interface Resultado {
  aciertos: number;
  total: number;
  msPromedio: number;
  nivelJugado: NivelCalculo;
  nivelNuevo: NivelCalculo;
}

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

function segundos(ms: number): string {
  return formatearNumero(Math.round(ms / 1000));
}

/** El porqué del nivel nuevo, con los números de la ronda. */
export function motivoDeNivel(r: Resultado): string {
  const { aciertos, total, nivelJugado, nivelNuevo } = r;
  const ritmo = `${segundos(r.msPromedio)} s por ejercicio`;
  const meta = METAS_CALCULO[nivelJugado];
  if (nivelNuevo > nivelJugado) return `Subes al nivel ${nivelNuevo}: acertaste ${aciertos} de ${total} en ${ritmo}.`;
  if (nivelNuevo < nivelJugado) {
    return `Bajas al nivel ${nivelNuevo}: acertaste ${aciertos} de ${total}; con la mitad o menos conviene afianzar el nivel anterior.`;
  }
  if (nivelJugado === 3 && aciertos / total >= 0.8 && r.msPromedio <= meta * 1000) {
    return `Sigues en el nivel 3, el más alto: acertaste ${aciertos} de ${total} en ${ritmo}.`;
  }
  if (aciertos / total >= 0.8) {
    return `Te quedas en el nivel ${nivelJugado}: acertaste ${aciertos} de ${total}, pero en ${ritmo} y la meta es ${meta} s. Para subir hay que acertar al menos el 80 % dentro de la meta.`;
  }
  return `Te quedas en el nivel ${nivelJugado}: acertaste ${aciertos} de ${total}. Para subir hay que acertar al menos el 80 % en ${meta} s por ejercicio o menos.`;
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
  const [resultado, setResultado] = useState<Resultado | null>(null);

  const retroRef = useRef<HTMLDivElement>(null);
  const encabezadoRef = useRef<HTMLHeadingElement>(null);
  const enfocarRetro = useRef(false);
  const enfocarEncabezado = useRef(false);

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
    setFase('fin');
  }

  function otraRonda() {
    setRonda(generarRonda(nivel, crearAzar(semillaNueva()), CUANTOS));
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
          <button type="button" onClick={empezar}>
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
          Ritmo: {segundos(resultado.msPromedio)} s por ejercicio, frente a la meta de{' '}
          {METAS_CALCULO[resultado.nivelJugado]} s.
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
