import { useEffect, useMemo, useRef, useState } from 'preact/hooks';
import type { TargetedKeyboardEvent } from 'preact';
import { formatearFecha } from '@motor/lib/fechas';
import { enlace } from '@motor/lib/rutas';
import {
  avisoFrescura,
  buscarPorNbc,
  clavesHermanas,
  enlaceSimo,
  entradasBusqueda,
  lugaresDe,
  segunFormacion,
  sugerir,
  type FiltroEmpleos,
  type MiFormacion,
  type NbcIndice,
} from '../lib/buscador';
import { agruparRutas, etiquetaCorporacion, etiquetaOpcion, textoConteo, textoDisciplinas, textoReserva, textoRuta } from '../lib/buscador-vista';
import { almacenLocal, cargarBusqueda, guardarBusqueda } from '../lib/busqueda-almacen';
import { slugCorporacion, type EmpleoIndice, type IndiceEmpleos, type NivelEstudio } from '../lib/opec';
import FichaEmpleo from './FichaEmpleo';

const FILTRO_VACIO: FiltroEmpleos = { nivel: null, corporacion: null, departamento: null, vacantesMin: 0 };
const FORMACION_VACIA: MiFormacion = { nivel: null, disciplina: null };
const NIVELES_ESTUDIO: { valor: NivelEstudio; texto: string }[] = [
  { valor: 'profesional', texto: 'Carrera profesional' },
  { valor: 'tecnologico', texto: 'Carrera tecnológica' },
  { valor: 'tecnico-profesional', texto: 'Carrera técnica profesional' },
];
const POR_PAGINA = 30;
const SNIES = 'https://hecaa.mineducacion.gov.co/consultaspublicas/programas';
const SIMO = 'https://simo.cnsc.gov.co/#ofertaEmpleo';
const ID_LISTA = 'nbc-sugerencias';
const idOpcion = (i: number) => `nbc-sugerencia-${i}`;

/**
 * `#corporacion=cvc` deja el filtro puesto y `#corporacion=todas` lo quita (`undefined`: el ancla no dice nada);
 * `#opec-251069` abre la ficha. Las anclas no cambian la petición, así que funcionan sin conexión.
 */
const corporacionDelAncla = (hash: string): string | null | undefined => {
  const slug = /^#corporacion=([a-z0-9-]+)$/.exec(hash)?.[1];
  return slug === 'todas' ? null : slug;
};
const opecDelAncla = (hash: string) => {
  const m = /^#opec-(\d+)$/.exec(hash);
  return m ? Number(m[1]) : null;
};
const empleoDelAncla = (hash: string) => {
  const m = /^#empleo-(\d+)$/.exec(hash);
  return m ? Number(m[1]) : null;
};

const plural = (n: number, uno: string, varios: string) => `${n.toLocaleString('es-CO')} ${n === 1 ? uno : varios}`;
const ordenadas = (valores: Iterable<string>) => [...new Set(valores)].sort((a, b) => a.localeCompare(b, 'es'));

/** Pares de sugerencias que nombran el mismo núcleo con dos claves (SIMO usa «ARQUITECTURA Y AFINES» y «ARQUITECTURA»). */
function paresHermanos(sugerencias: NbcIndice[]): [NbcIndice, NbcIndice][] {
  const pares: [NbcIndice, NbcIndice][] = [];
  sugerencias.forEach((a, i) => {
    for (const b of clavesHermanas(a.clave, sugerencias.slice(i + 1))) pares.push([a, b]);
  });
  return pares;
}

/** La marca de las vacantes reservadas para personas con discapacidad: sin ella se leerían como abiertas a todos. */
function MarcaReserva({ empleo }: { empleo: EmpleoIndice }) {
  const texto = textoReserva(empleo);
  return texto ? <p class="marca-reserva">{texto}</p> : null;
}

type Carga = { tipo: 'cargando' } | { tipo: 'listo'; indice: IndiceEmpleos } | { tipo: 'error' };

export default function BuscadorEmpleos() {
  const [carga, setCarga] = useState<Carga>({ tipo: 'cargando' });
  const [restaurado, setRestaurado] = useState(false);
  const [texto, setTexto] = useState('');
  const [nbc, setNbc] = useState<string | null>(null);
  const [filtro, setFiltro] = useState<FiltroEmpleos>(FILTRO_VACIO);
  const [formacion, setFormacion] = useState<MiFormacion>(FORMACION_VACIA);
  const [abierto, setAbierto] = useState(false);
  const [activo, setActivo] = useState(-1);
  const [hash, setHash] = useState('');
  const [visibles, setVisibles] = useState(POR_PAGINA);
  const anclaAtendida = useRef('');

  // Al montar: la búsqueda guardada, el filtro del ancla y el índice (del precaché si no hay conexión).
  useEffect(() => {
    // Sin almacenamiento (bloqueado o en modo privado) se empieza vacío: `almacenLocal` no lanza.
    const guardada = cargarBusqueda(almacenLocal() ?? { getItem: () => null });
    const desdeAncla = corporacionDelAncla(location.hash);
    setNbc(guardada.nbc);
    setFiltro({ ...guardada.filtro, corporacion: desdeAncla === undefined ? guardada.filtro.corporacion : desdeAncla });
    setHash(location.hash);
    setRestaurado(true);

    const alCambiarAncla = () => {
      setHash(location.hash);
      const c = corporacionDelAncla(location.hash);
      if (c !== undefined) setFiltro((f) => ({ ...f, corporacion: c }));
    };
    addEventListener('hashchange', alCambiarAncla);

    fetch(enlace('/empleos/indice.json'))
      .then((r) => {
        if (!r.ok) throw new Error(`HTTP ${r.status}`);
        return r.json() as Promise<IndiceEmpleos>;
      })
      .then((indice) => setCarga({ tipo: 'listo', indice }))
      .catch(() => setCarga({ tipo: 'error' }));
    return () => removeEventListener('hashchange', alCambiarAncla);
  }, []);

  const indice = carga.tipo === 'listo' ? carga.indice : null;
  const empleos = indice?.empleos ?? [];
  const disponibles = useMemo(() => entradasBusqueda(empleos), [indice]);
  const opciones = useMemo(
    () => ({
      niveles: ordenadas(empleos.map((e) => e.nivel)),
      corporaciones: [...new Set(empleos.map((e) => e.corporacion))]
        .map((nombre) => ({ slug: slugCorporacion(nombre), etiqueta: etiquetaCorporacion(nombre) }))
        .sort((a, b) => a.etiqueta.localeCompare(b.etiqueta, 'es')),
      departamentos: ordenadas(empleos.flatMap((e) => e.departamentos)),
    }),
    [indice],
  );
  const elegido = disponibles.find((n) => n.clave === nbc) ?? null;

  // Con el índice cargado: lo guardado que ya no existe en los datos se descarta, y el campo muestra el NBC elegido.
  useEffect(() => {
    if (!indice || !restaurado) return;
    if (nbc !== null && !elegido) setNbc(null);
    if (elegido && texto === '') setTexto(elegido.nombre);
    setFiltro((f) => ({
      nivel: f.nivel !== null && opciones.niveles.includes(f.nivel) ? f.nivel : null,
      corporacion: f.corporacion !== null && opciones.corporaciones.some((c) => c.slug === f.corporacion) ? f.corporacion : null,
      departamento: f.departamento !== null && opciones.departamentos.includes(f.departamento) ? f.departamento : null,
      vacantesMin: f.vacantesMin,
    }));
  }, [indice, restaurado]);

  useEffect(() => {
    const almacen = restaurado ? almacenLocal() : null;
    if (almacen) guardarBusqueda(almacen, { nbc, filtro });
  }, [restaurado, nbc, filtro]);

  useEffect(() => setVisibles(POR_PAGINA), [nbc, filtro, formacion]);
  useEffect(() => setFormacion(FORMACION_VACIA), [nbc]);

  const sugerencias = useMemo(() => (elegido && texto === elegido.nombre ? [] : sugerir(texto, disponibles)), [texto, disponibles, elegido]);
  const expandido = abierto && sugerencias.length > 0;
  const sinSugerencias = indice !== null && elegido === null && texto.trim() !== '' && sugerencias.length === 0;
  const pares = expandido ? paresHermanos(sugerencias) : [];
  const hermanas = elegido ? clavesHermanas(elegido.clave, disponibles) : [];
  const resultado = useMemo(() => (indice && nbc ? buscarPorNbc(empleos, [nbc, ...clavesHermanas(nbc, disponibles).map((h) => h.clave)], filtro) : null), [indice, nbc, filtro]);

  const opecFicha = opecDelAncla(hash);
  const empleoFicha = opecFicha === null ? null : (empleos.find((e) => e.opec === opecFicha) ?? null);

  // Al volver de una ficha (`#empleo-<n>`), el foco va al enlace de ese resultado.
  useEffect(() => {
    const opec = empleoDelAncla(hash);
    if (opec === null || anclaAtendida.current === hash || !resultado) return;
    anclaAtendida.current = hash;
    const destino = document.getElementById(`empleo-${opec}`);
    destino?.scrollIntoView({ block: 'start' });
    destino?.querySelector<HTMLAnchorElement>('a[href^="#opec-"]')?.focus({ preventScroll: true });
  }, [hash, resultado]);
  useEffect(() => {
    if (empleoDelAncla(hash) === null) anclaAtendida.current = '';
  }, [hash]);

  function elegir(n: NbcIndice) {
    setNbc(n.clave);
    setTexto(n.nombre);
    setAbierto(false);
    setActivo(-1);
  }

  function alEscribir(valor: string) {
    setTexto(valor);
    if (elegido && valor !== elegido.nombre) setNbc(null);
    setAbierto(true);
    setActivo(-1);
  }

  function alTeclear(e: TargetedKeyboardEvent<HTMLInputElement>) {
    const n = sugerencias.length;
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      if (n === 0) return;
      if (!expandido) {
        setAbierto(true);
        setActivo(0);
      } else setActivo((a) => (a + 1) % n);
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      if (n === 0) return;
      if (!expandido) {
        setAbierto(true);
        setActivo(n - 1);
      } else setActivo((a) => (a <= 0 ? n - 1 : a - 1));
    } else if (e.key === 'Enter') {
      e.preventDefault();
      if (expandido && activo >= 0) elegir(sugerencias[activo]!);
    } else if (e.key === 'Escape') {
      if (expandido) {
        e.preventDefault();
        setAbierto(false);
        setActivo(-1);
      } else if (texto !== '') {
        e.preventDefault();
        alEscribir('');
      }
    }
  }

  const cambiarFiltro = <K extends keyof FiltroEmpleos>(clave: K, valor: FiltroEmpleos[K]) => setFiltro((f) => ({ ...f, [clave]: valor }));
  const listo = restaurado && indice !== null;
  const frescura = indice ? avisoFrescura(indice.consultado_en, new Date()) : null;

  const avisoOpec = (
    <p class="aviso-opec">
      El buscador muestra lo que dice la OPEC; no reemplaza la verificación de requisitos mínimos de la CNSC.
    </p>
  );
  const avisos = (
    <>
      {avisoOpec}
      {indice && (
        <p class="consulta-simo">
          Datos de SIMO consultados el {formatearFecha(new Date(indice.consultado_en))}.
          {frescura?.desactualizado &&
            ` Han pasado ${frescura.dias} días desde esa consulta: la OPEC puede haber cambiado con modificatorios. Confírmala en SIMO antes de inscribirte.`}
        </p>
      )}
    </>
  );

  if (indice && opecFicha !== null) {
    return (
      <div class="buscador-empleos" data-listo={listo ? 'true' : 'false'}>
        {empleoFicha ? (
          <FichaEmpleo empleo={empleoFicha} consultadoEn={indice.consultado_en} />
        ) : (
          <section aria-labelledby="ficha-titulo">
            <h2 id="ficha-titulo">OPEC {opecFicha}</h2>
            <p>
              No encontramos la OPEC {opecFicha} en los datos de este sitio. Puedes buscarla en{' '}
              <a href={enlaceSimo(opecFicha)}>SIMO</a> con su número.
            </p>
            <p>
              <a href="#buscador">Volver al buscador</a>
            </p>
          </section>
        )}
        {avisoOpec}
      </div>
    );
  }

  const coincidencias = segunFormacion(resultado?.coincidencias ?? [], formacion);
  const disciplinas = elegido ? ordenadas([elegido, ...hermanas].flatMap((n) => n.disciplinas)) : [];
  const porRevisar = resultado?.porRevisar ?? [];
  const lugares = lugaresDe(coincidencias.map((c) => c.empleo));

  return (
    <div class="buscador-empleos" id="buscador" data-listo={listo ? 'true' : 'false'}>
      {carga.tipo === 'cargando' && <p>Cargando los empleos de la OPEC…</p>}
      {carga.tipo === 'error' && (
        <p class="error">No se pudieron cargar los empleos. Revisa tu conexión y recarga la página.</p>
      )}

      <form class="filtros" role="search" aria-label="Buscar empleos" onSubmit={(e) => e.preventDefault()}>
        <div class="campo campo-nbc">
          <label for="nbc-entrada">Tu título o núcleo básico del conocimiento (NBC)</label>
          <p class="ayuda" id="nbc-ayuda">
            Escribe una palabra de tu título, como «Arquitecto», «Contador» o «Bachiller», y elige una opción de la lista.
          </p>
          <input
            id="nbc-entrada"
            type="text"
            role="combobox"
            autocomplete="off"
            spellcheck={false}
            aria-autocomplete="list"
            aria-expanded={expandido}
            aria-controls={ID_LISTA}
            aria-describedby="nbc-ayuda"
            aria-activedescendant={expandido && activo >= 0 ? idOpcion(activo) : undefined}
            value={texto}
            disabled={!listo}
            onInput={(e) => alEscribir(e.currentTarget.value)}
            onKeyDown={alTeclear}
            onFocus={() => setAbierto(true)}
            onBlur={() => {
              setAbierto(false);
              setActivo(-1);
            }}
          />
          <ul id={ID_LISTA} role="listbox" aria-label="Núcleos sugeridos" class="sugerencias" hidden={!expandido}>
            {expandido &&
              sugerencias.map((n, i) => (
                <li
                  key={n.clave}
                  id={idOpcion(i)}
                  role="option"
                  aria-selected={i === activo}
                  class={i === activo ? 'activa' : undefined}
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={() => elegir(n)}
                >
                  <span class="nombre-nbc">{n.nombre}</span> · {plural(n.empleos, 'empleo', 'empleos')} en total
                </li>
              ))}
          </ul>
          {pares.map(([a, b]) => (
            <p class="nota-hermanas" key={`${a.clave}|${b.clave}`}>
              «{a.nombre}» y «{b.nombre}» tienen nombres casi iguales en SIMO: con cualquiera verás los empleos de los dos.
            </p>
          ))}
          <p role="status" class="solo-lectores">
            {expandido ? `${plural(sugerencias.length, 'núcleo sugerido', 'núcleos sugeridos')}. Usa las flechas para elegir.` : ''}
          </p>
          {sinSugerencias && (
            <div class="sin-sugerencias">
              <p>
                <strong>No encontramos ese núcleo básico en la OPEC.</strong> Prueba con otra palabra de tu título o del
                núcleo básico del conocimiento (NBC).
              </p>
              <p>
                Puedes consultar tu programa en el <a href={SNIES}>buscador de programas del SNIES</a> y revisar la
                oferta directamente en <a href={SIMO}>SIMO</a>.
              </p>
            </div>
          )}
        </div>

        {elegido && hermanas.length > 0 && (
          <div class="nota-hermanas">
            {hermanas.map((h) => (
              <p key={h.clave}>
                SIMO también usa «{h.nombre}», un nombre casi igual: los resultados incluyen los dos.
              </p>
            ))}
          </div>
        )}

        {elegido && disciplinas.length > 0 && (
          <fieldset class="grupo-filtros">
            <legend>Tu formación</legend>
            <p class="ayuda ayuda-formacion">
              Algunos empleos nombran este núcleo, pero solo admiten ciertas carreras. Dinos la tuya para quitar los que
              no te sirven.
            </p>
            <div class="campo">
              <label for="mi-disciplina">Tu carrera</label>
              <select
                id="mi-disciplina"
                value={formacion.disciplina ?? ''}
                onChange={(e) => setFormacion({ ...formacion, disciplina: e.currentTarget.value || null })}
              >
                <option value="">Todas las del núcleo</option>
                {disciplinas.map((d) => (
                  <option key={d} value={d}>
                    {d}
                  </option>
                ))}
              </select>
            </div>
            <div class="campo">
              <label for="mi-formacion">Tipo de carrera</label>
              <select
                id="mi-formacion"
                value={formacion.nivel ?? ''}
                onChange={(e) => setFormacion({ ...formacion, nivel: (e.currentTarget.value || null) as NivelEstudio | null })}
              >
                <option value="">Todos</option>
                {NIVELES_ESTUDIO.map((n) => (
                  <option key={n.valor} value={n.valor}>
                    {n.texto}
                  </option>
                ))}
              </select>
            </div>
          </fieldset>
        )}

        <fieldset class="grupo-filtros">
          <legend>Filtros</legend>
          <div class="campo">
            <label for="filtro-nivel">Nivel</label>
            <select id="filtro-nivel" value={filtro.nivel ?? ''} disabled={!listo} onChange={(e) => cambiarFiltro('nivel', e.currentTarget.value || null)}>
              <option value="">Todos</option>
              {opciones.niveles.map((n) => (
                <option key={n} value={n}>
                  {n}
                </option>
              ))}
            </select>
          </div>
          <div class="campo">
            <label for="filtro-corporacion">Corporación</label>
            <select
              id="filtro-corporacion"
              value={filtro.corporacion ?? ''}
              disabled={!listo}
              onChange={(e) => cambiarFiltro('corporacion', e.currentTarget.value || null)}
            >
              <option value="">Todas</option>
              {opciones.corporaciones.map((c) => (
                <option key={c.slug} value={c.slug}>
                  {c.etiqueta}
                </option>
              ))}
            </select>
          </div>
          <div class="campo">
            <label for="filtro-departamento">Departamento</label>
            <select
              id="filtro-departamento"
              value={filtro.departamento ?? ''}
              disabled={!listo}
              onChange={(e) => cambiarFiltro('departamento', e.currentTarget.value || null)}
            >
              <option value="">Todos</option>
              {opciones.departamentos.map((d) => (
                <option key={d} value={d}>
                  {d}
                </option>
              ))}
            </select>
          </div>
          <div class="campo">
            <label for="filtro-vacantes">Vacantes mínimas</label>
            <input
              id="filtro-vacantes"
              type="number"
              min={0}
              step={1}
              inputMode="numeric"
              value={filtro.vacantesMin}
              disabled={!listo}
              onInput={(e) => {
                const n = Math.floor(Number(e.currentTarget.value));
                cambiarFiltro('vacantesMin', Number.isFinite(n) && n > 0 ? n : 0);
              }}
            />
          </div>
          <button type="button" class="boton-secundario" disabled={!listo} onClick={() => setFiltro(FILTRO_VACIO)}>
            Quitar filtros
          </button>
        </fieldset>
      </form>

      {avisos}

      <section class="resultados" aria-labelledby="titulo-resultados">
        <h2 id="titulo-resultados">{elegido ? `Empleos cuya OPEC pide «${elegido.nombre}»` : 'Resultados'}</h2>
        <p role="status" class="conteo">
          {!listo
            ? ''
            : !elegido
              ? 'Escribe tu título y elige una opción de la lista para ver los empleos.'
              : `${textoConteo(coincidencias.map((c) => c.empleo))}${porRevisar.length > 0 ? ` Además, ${plural(porRevisar.length, 'empleo', 'empleos')} para revisar en SIMO.` : ''}`}
        </p>
        {lugares.length > 0 && (
          <>
            <h3 id="titulo-lugares">En qué lugares</h3>
            <div class="tabla-desplazable" role="region" aria-labelledby="titulo-lugares" tabIndex={0}>
              <table>
                <thead>
                  <tr>
                    <th scope="col">Corporación</th>
                    <th scope="col">Municipios</th>
                    <th scope="col">Empleos</th>
                    <th scope="col">Vacantes abiertas</th>
                    <th scope="col">Reservadas (discapacidad)</th>
                  </tr>
                </thead>
                <tbody>
                  {lugares.map((l) => (
                    <tr key={l.corporacion} data-corporacion={slugCorporacion(l.corporacion)}>
                      <th scope="row">{etiquetaCorporacion(l.corporacion)}</th>
                      <td>
                        {l.municipios.join(', ')} ({l.departamentos.join(', ')})
                      </td>
                      <td class="numero">{l.empleos}</td>
                      <td class="numero">{l.abiertas}</td>
                      <td class="numero">{l.reservadas}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <h3>Los empleos</h3>
          </>
        )}
        {coincidencias.length > 0 && (
          <ol class="lista-empleos">
            {coincidencias.slice(0, visibles).map(({ empleo: e, rutas }) => (
              <li key={e.opec} id={`empleo-${e.opec}`} class="empleo" data-opec={e.opec} data-vacantes={e.vacantes}>
                <h4>{e.denominacion}</h4>
                <MarcaReserva empleo={e} />
                <p class="datos-empleo">
                  OPEC {e.opec} · Código {e.codigo}, grado {e.grado} · Nivel {e.nivel} · {plural(e.vacantes, 'vacante', 'vacantes')}
                </p>
                <p class="datos-empleo">
                  {e.corporacion} · {e.municipios.join(', ')} ({e.departamentos.join(', ')})
                </p>
                {agruparRutas(rutas).map((g) => (
                  <div class="coincide" key={g.clave}>
                    <p class="coincide-por">Coincide por: {g.etiqueta}</p>
                    <ul>
                      {g.rutas.map((r, i) => {
                        const disciplinas = textoDisciplinas(r.nbc);
                        return (
                          <li class="ruta-nbc" key={i}>
                            {textoRuta(r.nbc)}.{disciplinas && <> <span>{disciplinas}</span></>}
                          </li>
                        );
                      })}
                    </ul>
                    <p class="requiere-ademas">Experiencia: {g.rutas[0]!.opcion.experiencia}</p>
                    {g.requisitoAdicional && <p class="requiere-ademas">Requiere además: {g.requisitoAdicional}</p>}
                  </div>
                ))}
                <a href={`#opec-${e.opec}`}>
                  Ver la ficha<span class="solo-lectores"> de la OPEC {e.opec}</span>
                </a>
              </li>
            ))}
          </ol>
        )}
        {coincidencias.length > visibles && (
          <button type="button" class="boton-secundario" onClick={() => setVisibles((v) => v + POR_PAGINA)}>
            Mostrar {Math.min(POR_PAGINA, coincidencias.length - visibles)} más (quedan {coincidencias.length - visibles})
          </button>
        )}
      </section>

      {porRevisar.length > 0 && (
        <section class="por-revisar" aria-labelledby="titulo-revisar">
          <h2 id="titulo-revisar">Revisa en SIMO</h2>
          <p>
            El buscador no pudo leer el requisito de estudio de {porRevisar.length === 1 ? 'este empleo' : `estos ${porRevisar.length} empleos`}.
            Puede que pidan tu título o tu núcleo: lee el requisito y búscalo en SIMO con su número.
          </p>
          <ul class="lista-empleos">
            {porRevisar.map((e) => (
              <li key={e.opec} id={`empleo-${e.opec}`} class="empleo">
                <h3>{e.denominacion}</h3>
                <MarcaReserva empleo={e} />
                <p class="datos-empleo">
                  OPEC {e.opec} · {e.corporacion} · {plural(e.vacantes, 'vacante', 'vacantes')}
                </p>
                <details>
                  <summary>El requisito de estudio, tal como lo publica SIMO</summary>
                  {e.opciones
                    .filter((o) => o.lectura.estado === 'revisar-en-simo')
                    .map((o) => (
                      <p key={`${o.origen}-${o.indice}`}>
                        <strong>{etiquetaOpcion(o).replace(/^./, (c) => c.toUpperCase())}:</strong> {o.estudio}
                      </p>
                    ))}
                </details>
                <p>
                  <a href={enlaceSimo(e.opec)}>OPEC {e.opec} — búscalo en SIMO</a>
                </p>
                <a href={`#opec-${e.opec}`}>
                  Ver la ficha<span class="solo-lectores"> de la OPEC {e.opec}</span>
                </a>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
