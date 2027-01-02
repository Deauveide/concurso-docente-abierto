import { useEffect, useState } from 'preact/hooks';
import type { JSX } from 'preact';
import { crearAzar, semillaNueva } from '../lib/azar';
import { cargarBanco, type BancoComponente, type PreguntaPublica } from '../lib/banco';
import type { ComponentePractica } from '../lib/esquemas';
import { fechaColombia } from '../lib/fechas';
import { calcularMemoria } from '../lib/memoria';
import { obtenerProgreso, type AlmacenProgreso } from '../lib/progreso';
import { armarRondaDeLeccion } from '../lib/ronda';
import { nuevaRonda, type RondaGuardada } from '../lib/ronda-guardada';
import { AvisoAlmacen } from './partes/AvisoAlmacen';
import { RondaPreguntas } from './partes/RondaPreguntas';

/** Cuántas preguntas trae la práctica de una lección. */
const PREGUNTAS_POR_RONDA = 3;

interface Props {
  /** Id de la lección, como `aprende/<componente>/<slug>`. */
  leccion: string;
  componente: ComponentePractica;
  urlPagina: string;
}

interface RondaActual {
  ronda: RondaGuardada;
  preguntas: PreguntaPublica[];
  enfocar: boolean;
}

/**
 * Tres preguntas de las que explica una lección, dentro de ella. Las respuestas se guardan como práctica, pero
 * la ronda no: son tres, y así no reemplaza la ronda del componente que haya quedado a medias.
 */
export function PracticaLeccion({ leccion, componente, urlPagina }: Props): JSX.Element {
  const [banco, setBanco] = useState<BancoComponente | null>(null);
  const [progreso, setProgreso] = useState<AlmacenProgreso | null>(null);
  const [errorCarga, setErrorCarga] = useState(false);
  const [persistente, setPersistente] = useState(true);
  const [actual, setActual] = useState<RondaActual | null>(null);

  useEffect(() => {
    let cancelado = false;
    Promise.all([cargarBanco(componente), obtenerProgreso()])
      .then(([b, prog]) => {
        if (cancelado) return;
        // Sin `leccion`: quien falla aquí ya está en la lección que lo explica.
        const propias = b.preguntas.filter((p) => p.leccion?.id === leccion).map((p) => ({ ...p, leccion: null }));
        const deLaLeccion = { ...b, preguntas: propias };
        setBanco(deLaLeccion);
        setProgreso(prog);
        setPersistente(prog.persistente);
        setActual(armar(deLaLeccion, prog, false));
      })
      .catch(() => {
        if (!cancelado) setErrorCarga(true);
      });
    return () => {
      cancelado = true;
    };
  }, [leccion, componente]);

  function armar(b: BancoComponente, prog: AlmacenProgreso, enfocar: boolean): RondaActual {
    const semilla = semillaNueva();
    const preguntas = armarRondaDeLeccion({
      preguntas: b.preguntas,
      memoria: calcularMemoria(prog.intentos(), fechaColombia(new Date())),
      cuantas: PREGUNTAS_POR_RONDA,
      azar: crearAzar(semilla),
    });
    return { ronda: nuevaRonda(preguntas, semilla, PREGUNTAS_POR_RONDA, null), preguntas, enfocar };
  }

  if (errorCarga) {
    return (
      <p role="alert" class="error-carga">
        No se pudieron cargar las preguntas. Revisa tu conexión y recarga la página.
      </p>
    );
  }
  if (!banco || !progreso || !actual) return <p class="cargando">Cargando preguntas…</p>;
  if (actual.preguntas.length === 0) {
    return <p class="sin-preguntas">Todavía no hay preguntas de este tema.</p>;
  }

  return (
    <div class="practica-contenedor practica-leccion" data-listo="true">
      <AvisoAlmacen persistente={persistente} />
      <RondaPreguntas
        key={actual.ronda.id}
        cual={null}
        ronda={actual.ronda}
        preguntas={actual.preguntas}
        retomada={false}
        bancos={[banco]}
        progreso={progreso}
        urlPagina={urlPagina}
        enfocarAlEmpezar={actual.enfocar}
        onPersistencia={setPersistente}
        onCorregir={(falladas) =>
          setActual({ ronda: nuevaRonda(falladas, semillaNueva(), falladas.length, null), preguntas: falladas, enfocar: true })
        }
        onOtra={() => setActual(armar(banco, progreso, true))}
      />
    </div>
  );
}
