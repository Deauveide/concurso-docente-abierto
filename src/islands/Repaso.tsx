import { useEffect, useMemo, useRef, useState } from 'preact/hooks';
import type { JSX } from 'preact';
import { cargarTarjetas, parrafos, type TarjetaPublica } from '../lib/banco';
import { obtenerProgreso, type AlmacenProgreso, type RegistroTarjeta } from '../lib/progreso';
import {
  crearPlanificador,
  tarjetasPendientes,
  NOTAS,
  type Nota,
  type Planificador,
} from '../lib/repaso';
import { NUEVAS_POR_DIA } from '@concurso/entrenamiento';
import { enlace } from '../lib/rutas';
import { AvisoAlmacen } from './partes/AvisoAlmacen';
import { EnlaceLeccion } from './partes/EnlaceLeccion';
import { EnlaceAporte, ProcedenciaPieza } from './partes/Procedencia';

interface Props {
  urlPagina: string;
}

function textoPendientes(n: number): string {
  return n === 1
    ? 'Te queda 1 tarjeta por repasar hoy.'
    : `Te quedan ${n} tarjetas por repasar hoy.`;
}

export function Repaso({ urlPagina }: Props): JSX.Element {
  const [tarjetas, setTarjetas] = useState<TarjetaPublica[]>([]);
  const [registros, setRegistros] = useState<Record<string, RegistroTarjeta>>({});
  const [pendientes, setPendientes] = useState<string[]>([]);
  const [almacen, setAlmacen] = useState<AlmacenProgreso | null>(null);
  const [planificador, setPlanificador] = useState<Planificador | null>(null);
  const [cargando, setCargando] = useState(true);
  const [errorCarga, setErrorCarga] = useState(false);
  const [mostrada, setMostrada] = useState(false);
  const [guardando, setGuardando] = useState(false);
  const [persistente, setPersistente] = useState(true);

  const guardandoRef = useRef(false);
  const encabezadoRef = useRef<HTMLHeadingElement>(null);
  const reversoRef = useRef<HTMLDivElement>(null);
  const enfocarEncabezado = useRef(false);

  useEffect(() => {
    let cancelado = false;
    Promise.all([cargarTarjetas(), obtenerProgreso(), crearPlanificador()])
      .then(([lista, prog, plan]) => {
        if (cancelado) return;
        const regs = { ...prog.tarjetas() };
        setTarjetas(lista);
        setAlmacen(prog);
        setPlanificador(plan);
        setRegistros(regs);
        setPersistente(prog.persistente);
        setPendientes(
          tarjetasPendientes(
            lista.map((t) => t.id),
            regs,
            new Date(),
            NUEVAS_POR_DIA
          )
        );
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

  const porId = useMemo(() => new Map(tarjetas.map((t) => [t.id, t])), [tarjetas]);
  const actualId = pendientes[0];
  const actual = actualId ? porId.get(actualId) : undefined;

  useEffect(() => {
    if (enfocarEncabezado.current) {
      enfocarEncabezado.current = false;
      encabezadoRef.current?.focus();
    }
  }, [actualId]);

  useEffect(() => {
    if (mostrada) reversoRef.current?.focus();
  }, [mostrada]);

  async function calificar(id: string, nota: Nota): Promise<void> {
    // Contra el doble toque: una sola calificación a la vez y solo de la tarjeta actual.
    if (guardandoRef.current || !planificador || id !== actualId) return;
    guardandoRef.current = true;
    setGuardando(true);
    try {
      const nuevo = planificador.calificar(registros[id], nota, new Date());
      const regs = { ...registros, [id]: nuevo };
      if (almacen) {
        try {
          await almacen.guardarTarjeta(id, nuevo);
        } catch {
          /* se sigue en memoria; el aviso explica que no se guarda */
        }
        setPersistente(almacen.persistente);
      }
      setRegistros(regs);
      enfocarEncabezado.current = true;
      setMostrada(false);
      setPendientes(
        tarjetasPendientes(
          tarjetas.map((t) => t.id),
          regs,
          new Date(),
          NUEVAS_POR_DIA
        )
      );
    } finally {
      guardandoRef.current = false;
      setGuardando(false);
    }
  }

  if (cargando) return <p class="cargando">Cargando tarjetas…</p>;

  if (errorCarga) {
    return (
      <p role="alert" class="error-carga">
        No se pudieron cargar las tarjetas. Revisa tu conexión y recarga la página.
      </p>
    );
  }

  if (tarjetas.length === 0) {
    return (
      <p class="sin-preguntas">Todavía no hay tarjetas. Se agregan en las próximas entregas.</p>
    );
  }

  return (
    <div class="repaso-contenedor" data-listo="true">
      <AvisoAlmacen persistente={persistente} />

      <div role="status" class="estado-repaso">
        {actual ? (
          <p>{textoPendientes(pendientes.length)}</p>
        ) : (
          <p>No tienes tarjetas pendientes por ahora.</p>
        )}
      </div>

      {!actual && (
        <p>
          <a href={enlace('/entrenar/practica/')} class="boton-enlace">
            Ir a la práctica
          </a>
        </p>
      )}

      {actual && (
        <article data-tarjeta={actual.id} key={actual.id}>
          <h2 tabIndex={-1} ref={encabezadoRef}>
            Tarjeta
          </h2>
          {parrafos(actual.anverso).map((p, i) => (
            <p key={i} class="anverso">
              {p}
            </p>
          ))}

          {!mostrada ? (
            <div class="botones-accion">
              <button type="button" onClick={() => setMostrada(true)}>
                Mostrar respuesta
              </button>
            </div>
          ) : (
            <div class="reverso" tabIndex={-1} ref={reversoRef}>
              <h3>Respuesta</h3>
              {parrafos(actual.reverso).map((p, i) => (
                <p key={i}>{p}</p>
              ))}

              <p id="pregunta-nota">¿Qué tan bien lo recordaste?</p>
              <div class="botones-accion" role="group" aria-labelledby="pregunta-nota">
                {NOTAS.map((n) => (
                  <button
                    type="button"
                    key={n.nota}
                    disabled={guardando}
                    onClick={() => void calificar(actual.id, n.nota)}
                  >
                    {n.texto}
                  </button>
                ))}
              </div>

              <EnlaceLeccion leccion={actual.leccion} />

              {actual.fuentes.length > 0 && (
                <div class="fuentes-seccion">
                  <h3>Fuentes</h3>
                  <ul>
                    {actual.fuentes.map((f, i) => (
                      <li key={i}>
                        <a href={f.url} target="_blank" rel="noopener">
                          {f.titulo}
                        </a>
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              <ProcedenciaPieza procedencia={actual.procedencia} />
              <p>
                <EnlaceAporte id={actual.id} titulo={actual.anverso} url={urlPagina} />
              </p>
            </div>
          )}
        </article>
      )}
    </div>
  );
}
