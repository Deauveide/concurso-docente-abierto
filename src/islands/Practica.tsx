import { useEffect, useMemo, useState } from 'preact/hooks';
import type { JSX } from 'preact';
import { PRACTICA } from '@concurso/entrenamiento';
import { crearAzar, semillaNueva } from '../lib/azar';
import { cargarBanco, type BancoComponente, type PreguntaPublica } from '../lib/banco';
import type { ComponentePractica, Contexto } from '../lib/esquemas';
import { fechaColombia } from '../lib/fechas';
import { calcularMemoria } from '../lib/memoria';
import { NOMBRES_CONTEXTO } from '../lib/nombres';
import { obtenerProgreso, type AlmacenProgreso } from '../lib/progreso';
import { armarRonda, type TamanoRonda } from '../lib/ronda';
import { borrarRonda, cargarRonda, type RondaGuardada } from '../lib/ronda-guardada';
import { AvisoAlmacen } from './partes/AvisoAlmacen';
import { RondaPreguntas } from './partes/RondaPreguntas';
import { almacenLocal } from './Prueba';

interface Props {
  componente: ComponentePractica;
  urlPagina: string;
}

interface RondaActual {
  ronda: RondaGuardada;
  preguntas: PreguntaPublica[];
  retomada: boolean;
  enfocar: boolean;
}

/** Una ronda sin empezar con esas preguntas. */
export function nuevaRonda(
  preguntas: readonly PreguntaPublica[],
  semilla: number,
  tamano: TamanoRonda,
  contexto: Contexto | null
): RondaGuardada {
  return {
    id: `practica-${Date.now()}-${semilla}`,
    semilla,
    preguntas: preguntas.map((p) => p.id),
    respuestas: {},
    indice: 0,
    tamano,
    contexto,
  };
}

/** Práctica de un componente, por rondas: la que quedó a medias se retoma; si no hay, se arma una. */
export function Practica({ componente, urlPagina }: Props): JSX.Element {
  const [banco, setBanco] = useState<BancoComponente | null>(null);
  const [progreso, setProgreso] = useState<AlmacenProgreso | null>(null);
  const [errorCarga, setErrorCarga] = useState(false);
  const [persistente, setPersistente] = useState(true);
  const [contexto, setContexto] = useState<Contexto | null>(null);
  const [tamano, setTamano] = useState<TamanoRonda>(PRACTICA.tamanoInicial);
  const [actual, setActual] = useState<RondaActual | null>(null);

  useEffect(() => {
    let cancelado = false;
    Promise.all([cargarBanco(componente), obtenerProgreso()])
      .then(([b, prog]) => {
        if (cancelado) return;
        setBanco(b);
        setProgreso(prog);
        setPersistente(prog.persistente);
        const porId = new Map(b.preguntas.map((p) => [p.id, p]));
        const ls = almacenLocal();
        const guardada = ls ? cargarRonda(ls, componente, (id) => porId.has(id)) : null;
        if (!guardada) {
          setActual(armar(b, prog, tamano, contexto, false));
          return;
        }
        setContexto(guardada.contexto);
        // La ronda de corregir guarda cuántas traía: ese número no es un tamaño de la lista.
        if (guardada.tamano === 'todas' || (PRACTICA.tamanos as readonly number[]).includes(guardada.tamano)) {
          setTamano(guardada.tamano);
        }
        setActual({
          ronda: guardada,
          preguntas: guardada.preguntas.map((id) => porId.get(id)!),
          retomada: true,
          enfocar: false,
        });
      })
      .catch(() => {
        if (!cancelado) setErrorCarga(true);
      });
    return () => {
      cancelado = true;
    };
  }, [componente]);

  const contextosDisponibles = useMemo(() => {
    const vistos = new Set<Contexto>();
    for (const p of banco?.preguntas ?? []) {
      for (const c of p.contextos) vistos.add(c);
      for (const c of (p.caso && banco?.casos[p.caso]?.contextos) || []) vistos.add(c);
    }
    return [...vistos].sort();
  }, [banco]);

  function armar(
    b: BancoComponente,
    prog: AlmacenProgreso,
    cuantas: TamanoRonda,
    ctx: Contexto | null,
    enfocar: boolean
  ): RondaActual {
    const semilla = semillaNueva();
    const preguntas = armarRonda({
      banco: b,
      memoria: calcularMemoria(prog.intentos(), fechaColombia(new Date())),
      tamano: cuantas,
      contexto: ctx ?? undefined,
      azar: crearAzar(semilla),
    });
    return { ronda: nuevaRonda(preguntas, semilla, cuantas, ctx), preguntas, retomada: false, enfocar };
  }

  /** Descarta la ronda en curso y empieza otra con lo que se haya elegido. */
  function otra(cuantas: TamanoRonda, ctx: Contexto | null, enfocar: boolean) {
    if (!banco || !progreso) return;
    const ls = almacenLocal();
    if (ls) borrarRonda(ls, componente);
    setTamano(cuantas);
    setContexto(ctx);
    setActual(armar(banco, progreso, cuantas, ctx, enfocar));
  }

  function corregir(falladas: PreguntaPublica[]) {
    setActual({
      ronda: nuevaRonda(falladas, semillaNueva(), falladas.length, contexto),
      preguntas: falladas,
      retomada: false,
      enfocar: true,
    });
  }

  if (errorCarga) {
    return (
      <p role="alert" class="error-carga">
        No se pudieron cargar las preguntas. Revisa tu conexión y recarga la página.
      </p>
    );
  }
  if (!banco || !progreso || !actual) return <p class="cargando">Cargando preguntas…</p>;
  if (banco.preguntas.length === 0) {
    return (
      <p class="sin-preguntas">
        Todavía no hay preguntas de este componente. Se agregan en las próximas entregas.
      </p>
    );
  }

  const { ronda, preguntas } = actual;
  const pedidas = ronda.tamano;
  return (
    <div class="practica-contenedor" data-listo="true">
      <AvisoAlmacen persistente={persistente} />

      <div class="ajustes-ronda">
        <div class="ajuste-ronda">
          <label for="tamano-ronda">Preguntas por ronda</label>
          <select
            id="tamano-ronda"
            value={String(tamano)}
            onChange={(e) => {
              const valor = e.currentTarget.value;
              otra(valor === 'todas' ? 'todas' : Number(valor), contexto, false);
            }}
          >
            {PRACTICA.tamanos.map((n) => (
              <option key={n} value={String(n)}>
                {n}
              </option>
            ))}
            <option value="todas">Todas</option>
          </select>
        </div>
        {contextosDisponibles.length > 0 && (
          <div class="ajuste-ronda">
            <label for="filtro-contexto">Contexto de los casos</label>
            <select
              id="filtro-contexto"
              value={contexto ?? ''}
              onChange={(e) => otra(tamano, (e.currentTarget.value || null) as Contexto | null, false)}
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
      </div>
      <p role="status" class="ayuda">
        {pedidas !== 'todas' && preguntas.length > 0 && preguntas.length < pedidas
          ? `Esta ronda trae ${preguntas.length} ${preguntas.length === 1 ? 'pregunta' : 'preguntas'} de las ${pedidas} que pediste.`
          : ''}
      </p>

      {preguntas.length === 0 ? (
        <p class="sin-preguntas">No hay preguntas que coincidan con el contexto seleccionado.</p>
      ) : (
        <RondaPreguntas
          key={ronda.id}
          cual={componente}
          ronda={ronda}
          preguntas={preguntas}
          retomada={actual.retomada}
          bancos={[banco]}
          progreso={progreso}
          urlPagina={urlPagina}
          enfocarAlEmpezar={actual.enfocar}
          onPersistencia={setPersistente}
          onCorregir={corregir}
          onOtra={() => otra(tamano, contexto, true)}
        />
      )}
    </div>
  );
}
