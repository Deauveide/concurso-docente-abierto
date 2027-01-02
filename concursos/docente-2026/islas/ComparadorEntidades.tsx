import { useEffect, useMemo, useState } from 'preact/hooks';
import {
  filtrarEntidades,
  formatearEntero,
  ordenarEntidades,
  textoConteo,
  type DatosOpec,
  type Entidad,
} from '../lib/entidades';
import type { Resumen2022 } from '../lib/cortes';
import { formatearFecha } from '@motor/lib/fechas';
import { enlace } from '@motor/lib/rutas';

interface Props {
  datos: DatosOpec;
  slugsConFicha: string[];
  /** Por `slug` de la entidad. */
  en2022: Record<string, Resumen2022>;
  consultado2022: string;
}

type Criterio = 'vacantes' | 'nombre';
type Tipo = Entidad['tipo_etc'];

const TIPOS: { valor: Tipo; texto: string }[] = [
  { valor: 'departamento', texto: 'Departamento' },
  { valor: 'municipio', texto: 'Municipio' },
  { valor: 'distrito', texto: 'Distrito' },
];
const TEXTO_TIPO = Object.fromEntries(TIPOS.map((t) => [t.valor, t.texto])) as Record<Tipo, string>;

export default function ComparadorEntidades({ datos, slugsConFicha, en2022, consultado2022 }: Props) {
  const [texto, setTexto] = useState('');
  const [departamento, setDepartamento] = useState('');
  const [tipo, setTipo] = useState<Tipo | ''>('');
  const [orden, setOrden] = useState<{ por: Criterio; dir: 'asc' | 'desc' }>({ por: 'vacantes', dir: 'desc' });
  // Los controles se habilitan al montar: así nada de lo que se escriba antes de hidratar se pierde.
  const [listo, setListo] = useState(false);
  useEffect(() => setListo(true), []);

  const departamentos = useMemo(
    () => [...new Set(datos.entidades.map((e) => e.departamento))].sort((a, b) => a.localeCompare(b, 'es')),
    [datos],
  );
  const fichas = useMemo(() => new Set(slugsConFicha), [slugsConFicha]);
  const filas = ordenarEntidades(
    filtrarEntidades(datos.entidades, { texto, departamento: departamento || undefined, tipo: tipo || undefined }),
    orden.por,
    orden.dir,
  );
  const vacantes = filas.reduce((suma, e) => suma + e.vacantes, 0);
  // Algunas entidades aparecen con 0 vacantes: el conteo dice cuántas de las filas sí tienen.
  const conVacantes = filas.filter((e) => e.vacantes > 0).length;

  function ordenarPor(por: Criterio) {
    setOrden((o) =>
      o.por === por ? { por, dir: o.dir === 'asc' ? 'desc' : 'asc' } : { por, dir: por === 'vacantes' ? 'desc' : 'asc' },
    );
  }

  const cabeceraOrdenable = (por: Criterio, etiqueta: string) => {
    const activa = orden.por === por;
    return (
      <th scope="col" aria-sort={activa ? (orden.dir === 'asc' ? 'ascending' : 'descending') : undefined}>
        <button type="button" class="boton-orden" disabled={!listo} onClick={() => ordenarPor(por)}>
          {etiqueta}
          <span aria-hidden="true">{activa ? (orden.dir === 'asc' ? ' ▲' : ' ▼') : ' ↕'}</span>
        </button>
      </th>
    );
  };

  return (
    <div class="comparador" data-listo={listo ? 'true' : 'false'}>
      <form class="filtros" role="search" aria-label="Filtrar entidades" onSubmit={(e) => e.preventDefault()}>
        <div class="campo">
          <label for="buscar-entidad">Buscar entidad</label>
          <input
            id="buscar-entidad"
            type="search"
            value={texto}
            disabled={!listo}
            onInput={(e) => setTexto(e.currentTarget.value)}
          />
        </div>
        <div class="campo">
          <label for="filtro-departamento">Departamento</label>
          <select
            id="filtro-departamento"
            value={departamento}
            disabled={!listo}
            onChange={(e) => setDepartamento(e.currentTarget.value)}
          >
            <option value="">Todos</option>
            {departamentos.map((d) => (
              <option key={d} value={d}>
                {d}
              </option>
            ))}
          </select>
        </div>
        <div class="campo">
          <label for="filtro-tipo">Tipo de entidad</label>
          <select
            id="filtro-tipo"
            value={tipo}
            disabled={!listo}
            onChange={(e) => setTipo(e.currentTarget.value as Tipo | '')}
          >
            <option value="">Todos</option>
            {TIPOS.map((t) => (
              <option key={t.valor} value={t.valor}>
                {t.texto}
              </option>
            ))}
          </select>
        </div>
      </form>

      <p role="status" class="conteo">
        {`${textoConteo(filas.length, vacantes)} · ${formatearEntero(conVacantes)} con vacantes`}
      </p>
      <p>
        Vacantes de 2026: <a href="https://simo.cnsc.gov.co/">SIMO</a>, consulta del{' '}
        {formatearFecha(new Date(datos.consultado_en))}. Datos de 2022: SIMO y{' '}
        <a href="https://bnle.cnsc.gov.co/">Banco Nacional de Listas de Elegibles</a>, consulta del{' '}
        {formatearFecha(new Date(consultado2022))}.
      </p>

      <div class="tabla-desplazable" role="region" aria-labelledby="titulo-tabla-entidades" tabIndex={0}>
        <table>
          <caption id="titulo-tabla-entidades" class="solo-lectores">
            Vacantes de Lengua Castellana en 2026 y en 2022, y último puntaje que alcanzó en 2022, por entidad
          </caption>
          <thead>
            <tr>
              {cabeceraOrdenable('nombre', 'Entidad')}
              {cabeceraOrdenable('vacantes', 'Vacantes 2026')}
              <th scope="col">Vacantes 2022</th>
              <th scope="col">Último puntaje en 2022</th>
            </tr>
          </thead>
          <tbody>
            {filas.map((e) => {
              const { vacantes: vacantesAntes, zonas } = en2022[e.slug];
              return (
                <tr key={e.slug}>
                  <th scope="row">
                    <span class="nombre-entidad">{e.entidad}</span>
                    <span class="detalle-entidad">
                      {e.departamento} · {TEXTO_TIPO[e.tipo_etc]}
                    </span>
                    <span class="enlaces-entidad">
                      {fichas.has(e.slug) && (
                        <a href={enlace(`/entidades/${e.slug}/`)}>
                          Ver ficha<span class="solo-lectores"> de {e.entidad}</span>
                        </a>
                      )}
                      <a href={e.acuerdo_url}>
                        Ver acuerdo (PDF)<span class="solo-lectores"> de {e.entidad}</span>
                      </a>
                    </span>
                  </th>
                  <td class="numero vacantes-2026">{e.vacantes}</td>
                  <td class="numero">{vacantesAntes}</td>
                  <td>
                    {zonas === null ? (
                      'No ofreció este empleo en 2022'
                    ) : (
                      <>
                        <div class="puntaje-zona">
                          <span class="zona">No rural</span> {zonas.no_rural}
                        </div>
                        <div class="puntaje-zona">
                          <span class="zona">Rural</span> {zonas.rural}
                        </div>
                      </>
                    )}
                  </td>
                </tr>
              );
            })}
            {filas.length === 0 && (
              <tr>
                <td colSpan={4}>Ninguna entidad coincide con la búsqueda.</td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
