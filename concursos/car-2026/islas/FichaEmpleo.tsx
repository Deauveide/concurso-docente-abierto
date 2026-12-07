import { useEffect, useRef, useState } from 'preact/hooks';
import { formatearFecha } from '@motor/lib/fechas';
import { enlace } from '@motor/lib/rutas';
import { enlaceSimo } from '../lib/buscador';
import { etiquetaOpcion, textoReserva } from '../lib/buscador-vista';
import { HECHOS_CAR } from '../hechos';
import { slugCorporacion, type DetalleEmpleo, type EmpleoIndice } from '../lib/opec';

interface Props {
  empleo: EmpleoIndice;
  consultadoEn: string;
}

type EstadoDetalle = { tipo: 'cargando' } | { tipo: 'listo'; detalle: DetalleEmpleo | null } | { tipo: 'error' };

// Un archivo por corporación; se pide una vez por visita. Lo sirve el precaché, así que abre sin conexión.
const detallesPedidos = new Map<string, Promise<Record<string, DetalleEmpleo>>>();

function pedirDetalles(slug: string): Promise<Record<string, DetalleEmpleo>> {
  let pedido = detallesPedidos.get(slug);
  if (!pedido) {
    pedido = fetch(enlace(`/empleos/detalle/${slug}.json`)).then((r) => {
      if (!r.ok) throw new Error(`HTTP ${r.status}`);
      return r.json() as Promise<Record<string, DetalleEmpleo>>;
    });
    pedido.catch(() => detallesPedidos.delete(slug));
    detallesPedidos.set(slug, pedido);
  }
  return pedido;
}

const plural = (n: number, uno: string, varios: string) => `${n} ${n === 1 ? uno : varios}`;

/** La ficha de un empleo: se abre con el ancla `#opec-<n>`, sin cambiar la petición, así que abre sin conexión. */
export default function FichaEmpleo({ empleo, consultadoEn }: Props) {
  const [estado, setEstado] = useState<EstadoDetalle>({ tipo: 'cargando' });
  const titulo = useRef<HTMLHeadingElement>(null);
  const reserva = textoReserva(empleo);

  useEffect(() => {
    titulo.current?.focus();
    let vigente = true;
    setEstado({ tipo: 'cargando' });
    pedirDetalles(slugCorporacion(empleo.corporacion))
      .then((detalles) => vigente && setEstado({ tipo: 'listo', detalle: detalles[empleo.opec] ?? null }))
      .catch(() => vigente && setEstado({ tipo: 'error' }));
    return () => {
      vigente = false;
    };
  }, [empleo.opec, empleo.corporacion]);

  return (
    <section class="ficha-empleo" aria-labelledby="ficha-titulo">
      <p>
        <a href={`#empleo-${empleo.opec}`}>Volver a los resultados</a>
      </p>
      <h2 id="ficha-titulo" tabIndex={-1} ref={titulo}>
        OPEC {empleo.opec}: {empleo.denominacion}
      </h2>
      {reserva && (
        <div class="marca-reserva">
          <p>
            <strong>{reserva}.</strong> {HECHOS_CAR.inscripcionUnSoloEmpleo.nota}
          </p>
          <p>
            Antes de inscribirte, confirma en <a href={enlaceSimo(empleo.opec)}>SIMO</a> las condiciones de esta modalidad.
          </p>
        </div>
      )}
      <dl class="datos-ficha">
        <dt>Corporación</dt>
        <dd>{empleo.corporacion}</dd>
        <dt>Código y grado</dt>
        <dd>
          Código {empleo.codigo}, grado {empleo.grado}
        </dd>
        <dt>Modalidad</dt>
        <dd>{reserva ? `Abierto, ${reserva.charAt(0).toLowerCase()}${reserva.slice(1)}` : 'Abierto'}</dd>
        <dt>Nivel</dt>
        <dd>{empleo.nivel}</dd>
        <dt>Vacantes</dt>
        <dd>{plural(empleo.vacantes, 'vacante', 'vacantes')}</dd>
        <dt>Dónde</dt>
        <dd>
          {empleo.municipios.join(', ')} ({empleo.departamentos.join(', ')})
        </dd>
      </dl>

      <h3>Propósito</h3>
      {estado.tipo === 'cargando' && <p>Cargando el propósito y las funciones…</p>}
      {estado.tipo === 'error' && (
        <p class="error">No se pudieron cargar el propósito y las funciones. Revisa tu conexión y vuelve a abrir la ficha.</p>
      )}
      {estado.tipo === 'listo' && estado.detalle === null && <p>SIMO no trae el detalle de este empleo.</p>}
      {estado.tipo === 'listo' && estado.detalle !== null && (
        <>
          <p class="proposito">{estado.detalle.proposito || 'SIMO no trae el propósito de este empleo.'}</p>
          <h3>Funciones</h3>
          {estado.detalle.funciones.length > 0 ? (
            <ul class="funciones">
              {estado.detalle.funciones.map((f, i) => (
                <li key={i}>{f}</li>
              ))}
            </ul>
          ) : (
            <p>SIMO no trae las funciones de este empleo.</p>
          )}
        </>
      )}

      <h3>Requisitos mínimos</h3>
      <p>Tal como los publica la OPEC: el requisito principal y sus alternativas.</p>
      {empleo.opciones.map((o) => {
        const nombre = etiquetaOpcion(o);
        return (
          <div class="opcion-requisito" key={`${o.origen}-${o.indice}`}>
            <h4>{nombre.charAt(0).toUpperCase() + nombre.slice(1)}</h4>
            <dl>
              <dt>Estudio</dt>
              <dd>{o.estudio}</dd>
              <dt>Experiencia</dt>
              <dd>{o.experiencia}</dd>
              {o.otros && (
                <>
                  <dt>Otros requisitos</dt>
                  <dd>{o.otros}</dd>
                </>
              )}
            </dl>
          </div>
        );
      })}
      <p>
        <a class="boton-aporte" href={`${enlace('/herramientas/antecedentes/')}#opec-${empleo.opec}`}>
          Calcular mis antecedentes para este empleo
        </a>
      </p>

      <h3>Equivalencias</h3>
      {empleo.equivalencias.length > 0 ? (
        <ul>
          {empleo.equivalencias.map((q, i) => (
            <li key={i}>{q}</li>
          ))}
        </ul>
      ) : (
        <p>Los datos públicos de SIMO no traen equivalencias para este empleo. Si te interesan, revísalas en SIMO.</p>
      )}

      <p>Datos de SIMO consultados el {formatearFecha(new Date(consultadoEn))}.</p>
      <p>
        <a href={enlaceSimo(empleo.opec)}>OPEC {empleo.opec} — búscalo en SIMO</a>. SIMO no tiene un enlace directo a
        cada empleo: escribe el número en el campo «Número OPEC».
      </p>
    </section>
  );
}
