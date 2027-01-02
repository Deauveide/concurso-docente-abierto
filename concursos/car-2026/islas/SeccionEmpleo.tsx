import { useEffect, useRef, useState } from 'preact/hooks';
import type { JSX } from 'preact';
import { consultaDeEjes } from '@motor/lib/cuestionario';
import type { Dominio } from '@motor/lib/dominio';
import { formatearFecha } from '@motor/lib/fechas';
import { enlace } from '@motor/lib/rutas';
import { enlaceSimo } from '../lib/buscador';
import { textoReserva } from '../lib/buscador-vista';
import { almacenLocal } from '../lib/busqueda-almacen';
import { avisoDeNivel, type DetallePublicado } from '../lib/opec';
import { pedirEmpleo } from '../lib/pedir-detalle';
import { borrarEmpleoElegido, cargarEmpleoElegido, guardarEmpleoElegido } from '../lib/perfil-car';
import { temasDelEmpleo, type TemaDelEmpleo } from '../lib/temas-empleo';

interface Props {
  /** El avance de cada eje del banco, con la clave `<componente>/<eje>`. */
  dominioPorEje: Readonly<Record<string, Dominio>>;
}

type Estado =
  | { tipo: 'cargando' }
  | { tipo: 'error' }
  | { tipo: 'listo'; consultadoEn: string; empleo: DetallePublicado | null };

function opecDelAncla(): number | null {
  const m = /^#opec-(\d+)$/.exec(location.hash);
  return m ? Number(m[1]) : null;
}

function textoAvance(d: Dominio | undefined): string {
  if (!d || d.preguntas === 0) return 'sin empezar';
  if (d.estado === 'con-datos') return `${d.aciertos} de ${d.preguntas} acertadas`;
  return d.preguntas === 1 ? '1 respondida' : `${d.preguntas} respondidas`;
}

function textoDeDonde({ funciones, enProposito }: TemaDelEmpleo): string {
  if (funciones.length === 0) return 'Lo menciona el propósito';
  const cuantas = funciones.length === 1 ? '1 función' : `${funciones.length} funciones`;
  return `${funciones.length === 1 && !enProposito ? 'Lo menciona' : 'Lo mencionan'} ${cuantas}${enProposito ? ' y el propósito' : ''}`;
}

function Tema({ tema, proposito, avance }: { tema: TemaDelEmpleo; proposito: string; avance: string | null }): JSX.Element {
  const { nombre, eje } = tema.tema;
  return (
    <li>
      <p>
        <strong>{nombre}</strong>: <span>{avance ?? 'aún sin práctica'}</span>
      </p>
      {eje && (
        <a class="practicar-tema" href={`${enlace('/entrenar/cuestionario/')}${consultaDeEjes([eje])}`}>
          Practicar<span class="solo-lectores"> {nombre}</span>
        </a>
      )}
      <details>
        <summary>{textoDeDonde(tema)}</summary>
        {tema.enProposito && <p>Propósito: {proposito}</p>}
        {tema.funciones.map((f) => (
          <p key={f}>{f}</p>
        ))}
      </details>
    </li>
  );
}

function TemasDelEmpleo({ empleo, dominioPorEje }: { empleo: DetallePublicado } & Props): JSX.Element {
  const { temas, sinTema, total } = temasDelEmpleo(empleo);
  const ejes = temas.flatMap((t) => (t.tema.eje ? [t.tema.eje] : []));
  return (
    <>
      <h3 id="te-temas">Temas que mencionan sus funciones</h3>
      {temas.length === 0 ? (
        <p>Sus funciones no coinciden con ningún tema de este sitio. Léelas en la ficha: son tu mejor pista.</p>
      ) : (
        <>
          <ul class="temas-empleo" aria-labelledby="te-temas">
            {temas.map((t) => {
              const { id, eje } = t.tema;
              const avance = eje && textoAvance(dominioPorEje[`${eje.componente}/${eje.id}`]);
              return <Tema key={id} tema={t} proposito={empleo.proposito} avance={avance} />;
            })}
          </ul>
          {ejes.length > 0 && (
            <p>
              <a class="boton-aporte" href={`${enlace('/entrenar/cuestionario/')}${consultaDeEjes(ejes)}`}>
                Practicar los temas de este empleo
              </a>
            </p>
          )}
          {sinTema > 0 && (
            <p>
              {sinTema} de sus {total} funciones no {sinTema === 1 ? 'coincide' : 'coinciden'} con ningún tema de este sitio. Léelas en la
              ficha.
            </p>
          )}
        </>
      )}
      <p class="ayuda">
        Salen de leer las funciones que publica SIMO. No son los ejes oficiales de la prueba: la CNSC todavía no los publica.
      </p>
      <p>
        Practica también <a href={enlace('/entrenar/practica/base-comun/')}>la base común</a>, que sirve para cualquier empleo de una
        CAR.
      </p>
    </>
  );
}

/**
 * «Tu empleo» en Mi ruta: el mismo que recuerda la calculadora de antecedentes. Se elige con el ancla `#opec-<n>`,
 * que se limpia al guardarlo; sin almacenamiento, el ancla se queda y la sección funciona igual.
 */
export function SeccionEmpleo({ dominioPorEje }: Props): JSX.Element {
  const [opec, setOpec] = useState<number | null>(null);
  const [estado, setEstado] = useState<Estado>({ tipo: 'cargando' });
  const titulo = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    const leer = () => {
      const almacen = almacenLocal();
      const pedido = opecDelAncla();
      if (pedido === null) {
        setOpec(almacen ? cargarEmpleoElegido(almacen) : null);
        return;
      }
      if (almacen) {
        guardarEmpleoElegido(almacen, pedido);
        if (cargarEmpleoElegido(almacen) === pedido) history.replaceState(null, '', location.pathname + location.search);
      }
      setOpec(pedido);
      titulo.current?.focus();
    };
    leer();
    addEventListener('hashchange', leer);
    return () => removeEventListener('hashchange', leer);
  }, []);

  useEffect(() => {
    if (opec === null) return;
    let vigente = true;
    setEstado({ tipo: 'cargando' });
    pedirEmpleo(opec)
      .then((r) => vigente && setEstado({ tipo: 'listo', ...r }))
      .catch(() => vigente && setEstado({ tipo: 'error' }));
    return () => {
      vigente = false;
    };
  }, [opec]);

  function quitar() {
    const almacen = almacenLocal();
    if (almacen) borrarEmpleoElegido(almacen);
    if (opecDelAncla() !== null) history.replaceState(null, '', location.pathname + location.search);
    setOpec(null);
    titulo.current?.focus();
  }

  const empleo = estado.tipo === 'listo' ? estado.empleo : null;
  const reserva = empleo && textoReserva(empleo);
  const avisoNivel = empleo && avisoDeNivel(empleo.nivel);

  return (
    <section class="tu-empleo" aria-labelledby="mr-empleo">
      <h2 id="mr-empleo" tabIndex={-1} ref={titulo}>
        Tu empleo
      </h2>
      {opec === null ? (
        <p>
          <a href={enlace('/empleos/')}>Busca un empleo</a> y toca «Preparar este empleo» en su ficha: aquí verás los temas que
          mencionan sus funciones.
        </p>
      ) : (
        <>
          {estado.tipo === 'cargando' && <p>Cargando la OPEC {opec}…</p>}
          {estado.tipo === 'error' && (
            <p role="alert">No se pudieron cargar los datos de tu empleo (OPEC {opec}). Revisa tu conexión y recarga la página.</p>
          )}
          {estado.tipo === 'listo' && !empleo && (
            <p>
              La OPEC {opec} no está en los datos de este sitio, consultados el {formatearFecha(new Date(estado.consultadoEn))}. Búscala
              por su número en <a href={enlaceSimo(opec)}>SIMO</a>.
            </p>
          )}
          {empleo && (
            <>
              <p>
                <strong>{empleo.denominacion}</strong>, código {empleo.codigo}, grado {empleo.grado}
              </p>
              <p>
                {empleo.corporacion}. {empleo.municipios.join(', ')} · {empleo.vacantes}{' '}
                {empleo.vacantes === 1 ? 'vacante' : 'vacantes'} · OPEC {opec}
              </p>
              {reserva && <p>{reserva}.</p>}
            </>
          )}
          <div class="botones-accion">
            {empleo && <a href={`${enlace('/empleos/')}#opec-${opec}`}>Ver la ficha</a>}
            <a href={enlace('/empleos/')}>Cambiar</a>
            <button type="button" onClick={quitar}>
              Quitar
            </button>
          </div>
          {avisoNivel && <p class="aviso-nivel">{avisoNivel}</p>}
          {empleo && <TemasDelEmpleo empleo={empleo} dominioPorEje={dominioPorEje} />}
        </>
      )}
    </section>
  );
}
