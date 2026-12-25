import { useEffect, useMemo, useState } from 'preact/hooks';
import { formatearFecha } from '@motor/lib/fechas';
import { enlace } from '@motor/lib/rutas';
import { formatearEntero } from '../lib/entidades';
import {
  buscarCargos,
  escribirAncla,
  leerAncla,
  lugaresDelCargo,
  VIAS,
  type Coincidencia,
  type DatosCargos,
  type ResultadoCargo,
  type Via,
} from '../lib/postularse';

interface Props {
  datos: DatosCargos;
  slugsConFicha: string[];
}

const TITULO_GRUPO: Record<Coincidencia, string> = {
  nombra: 'Cargos que nombran tu título',
  parecido: 'Títulos parecidos: confírmalos antes de inscribirte',
  cualquiera: 'Cargos que admiten cualquier título como el tuyo',
};
const GRUPOS: Coincidencia[] = ['nombra', 'parecido', 'cualquiera'];
const plural = (n: number, uno: string, varios: string) => `${formatearEntero(n)} ${n === 1 ? uno : varios}`;

export default function BuscadorCargos({ datos, slugsConFicha }: Props) {
  const [via, setVia] = useState<Via>('profesional');
  const [texto, setTexto] = useState('');
  const [cargo, setCargo] = useState<string | null>(null);
  const [departamento, setDepartamento] = useState('');
  // Los controles se habilitan al montar: así nada de lo que se escriba antes de hidratar se pierde.
  const [listo, setListo] = useState(false);

  useEffect(() => {
    const leer = () => {
      const b = leerAncla(location.hash);
      if (!b) return;
      setVia(b.via);
      setTexto(b.texto);
      setCargo(b.cargo);
    };
    leer();
    setListo(true);
    addEventListener('hashchange', leer);
    return () => removeEventListener('hashchange', leer);
  }, []);

  const conCarrera = via === 'profesional' || via === 'licenciatura';
  const resultados = useMemo(() => buscarCargos(datos.cargos, texto, via), [datos, texto, via]);
  const totales = useMemo(() => {
    const t = new Map<string, { abiertas: number; entidades: number }>();
    for (const c of datos.cargos) {
      const lugares = lugaresDelCargo(datos.entidades, c.id, '').filter((l) => l.abiertas > 0);
      t.set(c.id, { abiertas: lugares.reduce((s, l) => s + l.abiertas, 0), entidades: lugares.length });
    }
    return t;
  }, [datos]);
  const departamentos = useMemo(
    () => [...new Set(datos.entidades.map((e) => e.departamento))].sort((a, b) => a.localeCompare(b, 'es')),
    [datos],
  );
  const fichas = useMemo(() => new Set(slugsConFicha), [slugsConFicha]);

  // Si el cargo elegido ya no está en los resultados, se muestran los lugares del primero.
  const elegido = resultados.find((r) => r.cargo.id === cargo) ?? resultados[0] ?? null;
  const lugares = elegido ? lugaresDelCargo(datos.entidades, elegido.cargo.id, departamento) : [];
  const abiertas = lugares.reduce((s, l) => s + l.abiertas, 0);

  // La dirección guarda la búsqueda, para compartirla o volver a ella.
  useEffect(() => {
    if (!listo || (conCarrera && texto.trim() === '')) return;
    history.replaceState(history.state, '', escribirAncla({ texto: conCarrera ? texto : '', via, cargo: elegido?.cargo.id ?? null }));
  }, [listo, texto, via, elegido?.cargo.id]);

  function verLugares(id: string) {
    setCargo(id);
    const destino = document.getElementById('titulo-lugares');
    destino?.scrollIntoView({ block: 'start' });
    destino?.focus({ preventScroll: true });
  }

  const tarjeta = ({ cargo: c, titulos, coincidencia }: ResultadoCargo) => {
    const t = totales.get(c.id)!;
    return (
      <li key={c.id} class="cargo" data-cargo={c.id}>
        <h4>{c.nombre}</h4>
        <p>
          <strong>{plural(t.abiertas, 'vacante abierta', 'vacantes abiertas')}</strong> en {plural(t.entidades, 'entidad', 'entidades')}.
        </p>
        <p>
          {coincidencia === 'parecido' ? 'El requisito dice, y no es idéntico a lo que escribiste: ' : 'El requisito dice: '}
          {titulos.map((x) => `«${x}»`).join('; ')} (Res. 3842 de 2022, numeral {c.numeral}).
        </p>
        {c.experiencia === null ? (
          <p>No requiere experiencia.</p>
        ) : (
          <details>
            <summary>Requiere experiencia: {c.experiencia.split(' LA CUAL')[0]!.toLowerCase().replace(/,$/, '')}</summary>
            {c.experiencia.split('\n').map((p, i) => (
              <p key={i}>{p}</p>
            ))}
          </details>
        )}
        <button type="button" onClick={() => verLugares(c.id)}>
          Ver lugares<span class="solo-lectores"> para {c.nombre}</span>
        </button>
      </li>
    );
  };

  return (
    <div class="comparador buscador-cargos" data-listo={listo ? 'true' : 'false'}>
      <form role="search" aria-label="Buscar cargos por título" onSubmit={(e) => e.preventDefault()}>
        <div class="campo">
          <label for="via">Qué título tienes</label>
          <select id="via" value={via} disabled={!listo} onChange={(e) => setVia(e.currentTarget.value as Via)}>
            {VIAS.map((v) => (
              <option key={v.valor} value={v.valor}>
                {v.texto}
              </option>
            ))}
          </select>
        </div>
        {conCarrera && (
          <div class="campo">
            <label for="carrera">Nombre de tu carrera, como está en el diploma</label>
            <input
              id="carrera"
              type="search"
              autocomplete="off"
              placeholder="Comunicación social"
              value={texto}
              disabled={!listo}
              onInput={(e) => setTexto(e.currentTarget.value)}
            />
          </div>
        )}
      </form>

      <h2>A qué puedes postularte</h2>
      <p role="status" class="conteo">
        {!listo
          ? ''
          : resultados.length > 0
            ? plural(resultados.length, 'cargo', 'cargos')
            : conCarrera && texto.trim() === ''
              ? 'Escribe tu carrera para ver los cargos.'
              : 'Ningún cargo nombra esa carrera.'}
      </p>
      {GRUPOS.map((g) => {
        const suyos = resultados.filter((r) => r.coincidencia === g);
        if (suyos.length === 0) return null;
        return (
          <section key={g} class={`grupo-${g}`}>
            <h3>{TITULO_GRUPO[g]}</h3>
            {g === 'parecido' && (
              <p>
                «La sola afinidad disciplinar de un título no enunciado en el Manual no habilita el cumplimiento del
                requisito» (Anexo Técnico, numeral 4). Compara el nombre de tu diploma con el del requisito. Si no es el
                mismo, pregúntale al Ministerio de Educación Nacional si está habilitado (Res. 3842 de 2022, numeral 3.2).
              </p>
            )}
            <ul class="lista-cargos">{suyos.map(tarjeta)}</ul>
          </section>
        );
      })}

      {elegido && (
        <section aria-labelledby="titulo-lugares">
          <h2 id="titulo-lugares" tabIndex={-1}>
            En qué lugares: {elegido.cargo.nombre}
          </h2>
          <div class="campo">
            <label for="departamento">Departamento</label>
            <select id="departamento" value={departamento} onChange={(e) => setDepartamento(e.currentTarget.value)}>
              <option value="">Todos</option>
              {departamentos.map((d) => (
                <option key={d} value={d}>
                  {d}
                </option>
              ))}
            </select>
          </div>
          <p class="conteo">
            {plural(lugares.length, 'entidad', 'entidades')} · {plural(abiertas, 'vacante abierta', 'vacantes abiertas')}
          </p>
          <p>
            Datos de <a href="https://simo.cnsc.gov.co/#ofertaEmpleo">SIMO</a> consultados el{' '}
            {formatearFecha(new Date(datos.consultado_en))}.
          </p>
          <div class="tabla-desplazable" role="region" aria-labelledby="titulo-lugares" tabIndex={0}>
            <table>
              <thead>
                <tr>
                  <th scope="col">Entidad</th>
                  <th scope="col">Departamento</th>
                  <th scope="col">Vacantes abiertas</th>
                  <th scope="col">Reservadas (discapacidad)</th>
                  <th scope="col">Más información</th>
                </tr>
              </thead>
              <tbody>
                {lugares.map((l) => (
                  <tr key={l.slug}>
                    <th scope="row">{l.entidad}</th>
                    <td>{l.departamento}</td>
                    <td class="numero">{formatearEntero(l.abiertas)}</td>
                    <td class="numero">{formatearEntero(l.reservadas)}</td>
                    <td>
                      {l.acuerdo_url && (
                        <a href={l.acuerdo_url}>
                          Acuerdo (PDF)<span class="solo-lectores"> de {l.entidad}</span>
                        </a>
                      )}
                      {fichas.has(l.slug) && (
                        <>
                          {l.acuerdo_url && ' · '}
                          <a href={enlace(`/entidades/${l.slug}/`)}>
                            Ficha<span class="solo-lectores"> de {l.entidad}</span>
                          </a>
                        </>
                      )}
                    </td>
                  </tr>
                ))}
                {lugares.length === 0 && (
                  <tr>
                    <td colSpan={5}>No hay vacantes de este cargo en ese departamento.</td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </section>
      )}
    </div>
  );
}
