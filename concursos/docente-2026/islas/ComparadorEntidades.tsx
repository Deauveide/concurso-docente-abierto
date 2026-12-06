import { useEffect, useMemo, useState } from 'preact/hooks';
import {
  filtrarEntidades,
  formatearEntero,
  ordenarEntidades,
  textoConteo,
  type DatosOpec,
  type Entidad,
} from '../lib/entidades';
import { formatearFecha } from '@motor/lib/fechas';
import { enlace } from '@motor/lib/rutas';

interface Props {
  datos: DatosOpec;
  slugsConFicha: string[];
}

type Criterio = 'vacantes' | 'nombre';
type Tipo = Entidad['tipo_etc'];

const TIPOS: { valor: Tipo; texto: string }[] = [
  { valor: 'departamento', texto: 'Departamento' },
  { valor: 'municipio', texto: 'Municipio' },
  { valor: 'distrito', texto: 'Distrito' },
];
const TEXTO_TIPO = Object.fromEntries(TIPOS.map((t) => [t.valor, t.texto])) as Record<Tipo, string>;

export default function ComparadorEntidades({ datos, slugsConFicha }: Props) {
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
        Datos de <a href="https://simo.cnsc.gov.co/">SIMO</a> consultados el {formatearFecha(new Date(datos.consultado_en))}.
      </p>

      <div class="tabla-desplazable" role="region" aria-labelledby="titulo-tabla-entidades" tabIndex={0}>
        <table>
          <caption id="titulo-tabla-entidades" class="solo-lectores">
            Entidades y vacantes de Lengua Castellana en la modalidad abierta
          </caption>
          <thead>
            <tr>
              {cabeceraOrdenable('nombre', 'Entidad')}
              <th scope="col">Departamento</th>
              <th scope="col">Tipo</th>
              {cabeceraOrdenable('vacantes', 'Vacantes de Lengua Castellana')}
              <th scope="col">Acuerdo</th>
              <th scope="col">Ficha</th>
            </tr>
          </thead>
          <tbody>
            {filas.map((e) => (
              <tr key={e.slug}>
                <th scope="row">{e.entidad}</th>
                <td>{e.departamento}</td>
                <td>{TEXTO_TIPO[e.tipo_etc]}</td>
                <td class="numero">{e.vacantes}</td>
                <td>
                  <a href={e.acuerdo_url}>
                    Ver acuerdo (PDF)<span class="solo-lectores"> de {e.entidad}</span>
                  </a>
                </td>
                <td>
                  {fichas.has(e.slug) && (
                    <a href={enlace(`/entidades/${e.slug}/`)}>
                      Ver ficha<span class="solo-lectores"> de {e.entidad}</span>
                    </a>
                  )}
                </td>
              </tr>
            ))}
            {filas.length === 0 && (
              <tr>
                <td colSpan={6}>Ninguna entidad coincide con la búsqueda.</td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
