import { useEffect, useMemo, useState } from 'preact/hooks';
import type { ComponentChildren } from 'preact';
import { formatearNumero, leerNumero, truncar2 } from '@motor/lib/numeros';
import { enlace } from '@motor/lib/rutas';
import { HECHOS_CAR } from '../hechos';
import {
  calcularAntecedentesCar,
  empleoParaCalculo,
  pesoAntecedentes,
  TABLAS_CAR,
  type EmpleoParaCalculo,
  type FactorCar,
  type PerfilCar,
  type TituloCar,
} from '../lib/antecedentes-car';
import { almacenLocal, cargarBusqueda } from '../lib/busqueda-almacen';
import { buscarPorNbc } from '../lib/buscador';
import { textoReserva } from '../lib/buscador-vista';
import type { EmpleoIndice, IndiceEmpleos, TipoExperiencia } from '../lib/opec';
import { cargarEmpleoElegido, cargarPerfilCar, guardarEmpleoElegido, guardarPerfilCar, PERFIL_CAR_VACIO } from '../lib/perfil-car';

type Carga = { tipo: 'cargando' } | { tipo: 'listo'; indice: IndiceEmpleos } | { tipo: 'error' };

type Dia = keyof PerfilCar['diasAdicionales'];
type Campo = 'horasEducacionInformal' | 'certificadosFormacionAcademica' | 'certificadosFormacionLaboral' | Dia;
type Textos = Record<Campo, string>;

const CAMPOS: Campo[] = [
  'horasEducacionInformal',
  'certificadosFormacionAcademica',
  'certificadosFormacionLaboral',
  'profesionalRelacionada',
  'profesional',
  'relacionada',
  'laboral',
];
const DIAS = new Set<Campo>(['profesionalRelacionada', 'profesional', 'relacionada', 'laboral']);
const TEXTOS_VACIOS = Object.fromEntries(CAMPOS.map((c) => [c, ''])) as Textos;
const MENSAJE_ERROR = 'Escribe un número mayor o igual a 0 (puedes usar coma decimal).';
const SIN_FILTRO = { nivel: null, corporacion: null, departamento: null, vacantesMin: 0 };

const TITULOS_PROFESIONAL: { valor: TituloCar; texto: string }[] = [
  { valor: 'doctorado', texto: 'Doctorado' },
  { valor: 'maestria', texto: 'Maestría' },
  { valor: 'especializacion', texto: 'Especialización' },
  { valor: 'profesional', texto: 'Otro título profesional' },
];
const TITULOS_TECNICO: { valor: TituloCar; texto: string }[] = [
  { valor: 'tecnologica', texto: 'Tecnológica' },
  { valor: 'tecnica-profesional', texto: 'Técnica profesional' },
  { valor: 'especializacion-tecnologica', texto: 'Especialización tecnológica' },
  { valor: 'especializacion-tecnica-profesional', texto: 'Especialización técnica profesional' },
];

const NOMBRE_TIPO: Record<Exclude<TipoExperiencia, 'no-requiere'>, string> = {
  'profesional-relacionada': 'profesional relacionada',
  profesional: 'profesional',
  relacionada: 'relacionada',
  laboral: 'laboral',
};

const { educacionInformal, jornadaParcial } = HECHOS_CAR;
const AYUDA_HORAS = `Suma las horas de los cursos de los últimos ${educacionInformal.valor.aniosAtras} años, contados hasta el cierre de inscripciones, de mínimo ${educacionInformal.valor.horasMinimas} horas cada uno y relacionados con las funciones del empleo (Anexo, 4.2 y 6.2).`;
const AYUDA_JORNADA = `Los tiempos traslapados cuentan una vez. Si trabajaste menos de ${jornadaParcial.valor.horasDiarias} horas diarias, suma las horas y divide entre ${jornadaParcial.valor.horasDiarias} (Anexo, 6.5).`;

const opecDelAncla = (hash: string): number | null => {
  const m = /^#opec-(\d+)$/.exec(hash);
  return m ? Number(m[1]) : null;
};

const f = formatearNumero;

function leer(p: PerfilCar, c: Campo): number {
  return DIAS.has(c) ? p.diasAdicionales[c as Dia] : p[c as Exclude<Campo, Dia>];
}

function poner(p: PerfilCar, c: Campo, n: number): PerfilCar {
  return DIAS.has(c) ? { ...p, diasAdicionales: { ...p.diasAdicionales, [c]: n } } : { ...p, [c]: n };
}

function textosDesde(p: PerfilCar): Textos {
  return Object.fromEntries(CAMPOS.map((c) => [c, leer(p, c) === 0 ? '' : f(leer(p, c))])) as Textos;
}

function alternar<T>(lista: readonly T[], valor: T, marcado: boolean): T[] {
  const sin = lista.filter((x) => x !== valor);
  return marcado ? [...sin, valor] : sin;
}

function perfilVacio(): PerfilCar {
  return { ...PERFIL_CAR_VACIO, titulos: [], diasAdicionales: { ...PERFIL_CAR_VACIO.diasAdicionales } };
}

/** La experiencia del requisito principal en palabras: «22 meses de experiencia profesional relacionada». */
function textoExperiencia(e: EmpleoParaCalculo): string {
  if (e.tipoExperiencia === 'no-requiere') return 'No requiere experiencia.';
  if (e.experienciaMeses === null) return 'No se pudieron leer los meses: revisa el requisito en SIMO.';
  const meses = `${e.experienciaMeses} ${e.experienciaMeses === 1 ? 'mes' : 'meses'}`;
  if (e.tipoExperiencia === null) return `${meses}; el requisito admite dos tipos de experiencia.`;
  return `${meses} de experiencia ${NOMBRE_TIPO[e.tipoExperiencia]}.`;
}

interface CampoProps {
  campo: Campo;
  etiqueta: string;
  ayuda?: string;
  texto: string;
  invalido: boolean;
  deshabilitado: boolean;
  alCambiar: (campo: Campo, texto: string) => void;
}

function CampoNumero({ campo, etiqueta, ayuda, texto, invalido, deshabilitado, alCambiar }: CampoProps) {
  const id = `campo-${campo}`;
  const ids = [ayuda ? `${id}-ayuda` : null, invalido ? `${id}-error` : null].filter(Boolean).join(' ');
  return (
    <div class="campo">
      <label for={id}>{etiqueta}</label>
      {ayuda && (
        <p class="ayuda" id={`${id}-ayuda`}>
          {ayuda}
        </p>
      )}
      <input
        id={id}
        type="text"
        inputmode="decimal"
        autocomplete="off"
        value={texto}
        disabled={deshabilitado}
        aria-invalid={invalido ? 'true' : undefined}
        aria-describedby={ids || undefined}
        onInput={(e) => alCambiar(campo, (e.currentTarget as HTMLInputElement).value)}
      />
      {invalido && (
        <p class="error" id={`${id}-error`}>
          {MENSAJE_ERROR}
        </p>
      )}
    </div>
  );
}

function Grupo({ legend, children }: { legend: string; children: ComponentChildren }) {
  return (
    <fieldset>
      <legend>{legend}</legend>
      {children}
    </fieldset>
  );
}

function EmpleoElegido({ empleo, calculo }: { empleo: EmpleoIndice; calculo: EmpleoParaCalculo }) {
  const principal = empleo.opciones.find((o) => o.origen === 'principal') ?? empleo.opciones[0];
  const reserva = textoReserva(empleo);
  return (
    <section class="empleo-elegido" aria-labelledby="empleo-titulo">
      <h2 id="empleo-titulo">
        OPEC {empleo.opec}: {empleo.denominacion}
      </h2>
      {reserva && (
        <p class="marca-reserva">
          <strong>{reserva}</strong>
        </p>
      )}
      <dl class="datos-ficha">
        <dt>Corporación</dt>
        <dd>{empleo.corporacion}</dd>
        <dt>Código y grado</dt>
        <dd>
          Código {empleo.codigo}, grado {empleo.grado}
        </dd>
        <dt>Nivel</dt>
        <dd>{empleo.nivel}</dd>
        <dt>Experiencia del requisito mínimo</dt>
        <dd>{textoExperiencia(calculo)}</dd>
      </dl>
      <h3>Requisito principal, tal como lo publica la OPEC</h3>
      <dl class="requisito-literal">
        <dt>Estudio</dt>
        <dd>{principal.estudio}</dd>
        <dt>Experiencia</dt>
        <dd>{principal.experiencia}</dd>
        {principal.otros && (
          <>
            <dt>Otros requisitos</dt>
            <dd>{principal.otros}</dd>
          </>
        )}
      </dl>
      <p>
        <a href={`${enlace('/empleos/')}#opec-${empleo.opec}`}>Ver la ficha del empleo</a> o{' '}
        <a href={enlace('/empleos/')}>elegir otro empleo</a>.
      </p>
    </section>
  );
}

function TablaFactores({ desglose, alterno }: { desglose: FactorCar[]; alterno: FactorCar[] | null }) {
  return (
    <table>
      <caption class="solo-lectores">Puntos por factor</caption>
      <thead>
        <tr>
          <th scope="col">Factor</th>
          {alterno ? (
            <>
              <th scope="col">Con la tabla 6.1.1</th>
              <th scope="col">Con la tabla 6.1.2</th>
            </>
          ) : (
            <>
              <th scope="col">Puntos</th>
              <th scope="col">Tope</th>
            </>
          )}
        </tr>
      </thead>
      <tbody>
        {desglose.map((d, i) => (
          <tr key={d.factor}>
            <th scope="row">{d.factor}</th>
            {alterno ? (
              <>
                <td>
                  {f(d.puntos)} de {f(d.tope)}
                </td>
                <td>
                  {f(alterno[i].puntos)} de {f(alterno[i].tope)}
                </td>
              </>
            ) : (
              <>
                <td>{f(d.puntos)}</td>
                <td>{f(d.tope)}</td>
              </>
            )}
          </tr>
        ))}
      </tbody>
    </table>
  );
}

/**
 * La calculadora de antecedentes atada a un empleo: el del ancla `#opec-<n>` o el último elegido, buscado en
 * `/empleos/indice.json`. El perfil y el empleo se guardan solo en este navegador; sin almacenamiento, calcula igual.
 */
export default function CalculadoraAntecedentesCar() {
  const [carga, setCarga] = useState<Carga>({ tipo: 'cargando' });
  const [opec, setOpec] = useState<number | null>(null);
  const [nbcBuscado, setNbcBuscado] = useState<string | null>(null);
  const [perfil, setPerfil] = useState<PerfilCar>(perfilVacio);
  const [textos, setTextos] = useState<Textos>(TEXTOS_VACIOS);
  const [invalidos, setInvalidos] = useState<Partial<Record<Campo, boolean>>>({});
  const [restaurado, setRestaurado] = useState(false);

  // Se carga después del primer render para que el HTML estático y el cliente coincidan.
  useEffect(() => {
    const almacen = almacenLocal();
    if (almacen) {
      const guardado = cargarPerfilCar(almacen);
      setPerfil(guardado);
      setTextos(textosDesde(guardado));
      setNbcBuscado(cargarBusqueda(almacen).nbc);
    }
    setOpec(opecDelAncla(location.hash) ?? (almacen ? cargarEmpleoElegido(almacen) : null));
    setRestaurado(true);

    const alCambiarAncla = () => {
      const n = opecDelAncla(location.hash);
      if (n !== null) setOpec(n);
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

  const empleo = carga.tipo === 'listo' && opec !== null ? (carga.indice.empleos.find((e) => e.opec === opec) ?? null) : null;

  useEffect(() => {
    const almacen = empleo ? almacenLocal() : null;
    if (empleo && almacen) guardarEmpleoElegido(almacen, empleo.opec);
  }, [empleo?.opec]);

  const calculo = useMemo(() => {
    if (!empleo) return null;
    // La búsqueda guardada dice por dónde llegó la persona; sin búsqueda, `coincidePorAlternativa` queda en false.
    const rutas = nbcBuscado ? buscarPorNbc([empleo], nbcBuscado, SIN_FILTRO).coincidencias[0]?.rutas : undefined;
    return empleoParaCalculo(empleo, rutas);
  }, [empleo, nbcBuscado]);

  const listo = restaurado && carga.tipo !== 'cargando';

  function actualizar(siguiente: PerfilCar) {
    if (!restaurado) return;
    setPerfil(siguiente);
    const almacen = almacenLocal();
    if (almacen) guardarPerfilCar(almacen, siguiente);
  }

  function cambiarNumero(campo: Campo, texto: string) {
    setTextos((t) => ({ ...t, [campo]: texto }));
    const n = leerNumero(texto);
    setInvalidos((i) => ({ ...i, [campo]: n === null }));
    if (restaurado && n !== null) actualizar(poner(perfil, campo, n));
  }

  const campo = (c: Campo, etiqueta: string, ayuda?: string) => (
    <CampoNumero
      campo={c}
      etiqueta={etiqueta}
      ayuda={ayuda}
      texto={textos[c]}
      invalido={invalidos[c] === true}
      deshabilitado={!restaurado}
      alCambiar={cambiarNumero}
    />
  );

  let contenido: ComponentChildren = null;
  if (carga.tipo === 'cargando') {
    contenido = <p>Cargando los empleos…</p>;
  } else if (carga.tipo === 'error') {
    contenido = <p class="error">No se pudieron cargar los empleos. Revisa tu conexión y vuelve a cargar la página.</p>;
  } else if (!empleo || !calculo) {
    contenido = (
      <div class="sin-empleo">
        {opec !== null && <p>No se encontró la OPEC {opec} en los datos del sitio.</p>}
        <p>
          Para calcular, elige primero un empleo en el <a href={enlace('/empleos/')}>buscador de empleos</a> y abre su ficha:
          ahí está el botón «Calcular mis antecedentes para este empleo».
        </p>
      </div>
    );
  } else {
    const resultado = calcularAntecedentesCar(calculo, perfil);
    const profesional = calculo.nivel === 'profesional' || calculo.nivel === 'asesor';
    const titulos = profesional ? TITULOS_PROFESIONAL : TITULOS_TECNICO;
    let cuerpo: ComponentChildren;
    if (!resultado.aplica) {
      cuerpo = (
        <section class="resultados" aria-labelledby="resultados-titulo">
          <h2 id="resultados-titulo">Resultado</h2>
          <p class="motivo">{resultado.motivo}</p>
        </section>
      );
    } else {
      const peso = pesoAntecedentes(calculo);
      const aporte = (total: number) => truncar2((total * peso.peso) / 100);
      const otro = resultado.alterno;
      const [bajo, alto] = otro ? [Math.min(resultado.total, otro.total), Math.max(resultado.total, otro.total)] : [resultado.total, resultado.total];
      const frase =
        bajo !== alto
          ? `Tu puntaje de antecedentes estaría entre ${f(bajo)} y ${f(alto)} de 100, según la tabla que aplique${
              peso.verificado ? ` (entre ${f(aporte(bajo))} y ${f(aporte(alto))} puntos del puntaje final, porque en este empleo los antecedentes pesan ${peso.peso} %).` : '.'
            }`
          : `Tu puntaje de antecedentes sería ${f(bajo)} de 100${
              peso.verificado ? ` (${f(aporte(bajo))} puntos del puntaje final, porque en este empleo los antecedentes pesan ${peso.peso} %).` : '.'
            }`;
      const grupo = TABLAS_CAR.grupos.valor.find(
        (g) => calculo.experienciaMeses !== null && calculo.experienciaMeses >= g.mesesDesde && (g.mesesHasta === null || calculo.experienciaMeses <= g.mesesHasta),
      );
      const minimo =
        calculo.experienciaMeses === null
          ? 'El requisito mínimo pide experiencia, pero no se pudieron leer sus meses'
          : `El requisito mínimo pide ${calculo.experienciaMeses} ${calculo.experienciaMeses === 1 ? 'mes' : 'meses'} de experiencia ${
              calculo.tipoExperiencia === null || calculo.tipoExperiencia === 'no-requiere' ? 'de uno de dos tipos' : NOMBRE_TIPO[calculo.tipoExperiencia]
            }`;
      const ayudaDias = `${minimo}. Escribe solo los días que pasan de ese mínimo${
        grupo ? `: se valoran hasta ${f(grupo.diasMaximos)} días (grupo ${grupo.grupo} del Anexo, 6.5)` : ''
      }. ${AYUDA_JORNADA}`;

      cuerpo = (
        <>
          <form onSubmit={(e) => e.preventDefault()} noValidate>
            <Grupo legend="Títulos adicionales al requisito mínimo">
              <p class="ayuda">
                Marca solo los títulos que tengas además del que pide el requisito mínimo y que se relacionen con las funciones
                del empleo. Si tienes dos del mismo nivel, la calculadora cuenta uno.
              </p>
              {titulos.map((t) => (
                <label class="casilla" key={t.valor}>
                  <input
                    type="checkbox"
                    checked={perfil.titulos.includes(t.valor)}
                    disabled={!restaurado}
                    onChange={(e) => actualizar({ ...perfil, titulos: alternar(perfil.titulos, t.valor, e.currentTarget.checked) })}
                  />
                  {t.texto}
                </label>
              ))}
            </Grupo>

            <Grupo legend="Cursos y formación para el trabajo">
              {campo('horasEducacionInformal', 'Horas de educación informal', AYUDA_HORAS)}
              {campo(
                'certificadosFormacionAcademica',
                'Certificados de formación académica',
                'Certificados de conocimientos académicos en educación para el trabajo y el desarrollo humano (ETDH).',
              )}
              {campo('certificadosFormacionLaboral', 'Certificados de formación laboral', 'Certificados de técnico laboral por competencias (ETDH).')}
            </Grupo>

            {!calculo.reservaDiscapacidad && (
              <Grupo legend="Experiencia adicional al requisito mínimo">
                <p class="ayuda">{ayudaDias}</p>
                {profesional ? (
                  <>
                    {campo('profesionalRelacionada', 'Días de experiencia profesional relacionada adicionales al mínimo')}
                    {campo('profesional', 'Días de experiencia profesional adicionales al mínimo')}
                  </>
                ) : (
                  <>
                    {campo('relacionada', 'Días de experiencia relacionada adicionales al mínimo')}
                    {campo('laboral', 'Días de experiencia laboral adicionales al mínimo')}
                  </>
                )}
              </Grupo>
            )}
          </form>

          <section class="resultados" aria-labelledby="resultados-titulo">
            <h2 id="resultados-titulo">Resultado</h2>
            {resultado.provisional && (
              <p class="marca-provisional">
                <strong>Provisional</strong>
              </p>
            )}
            <div aria-live="polite" aria-atomic="true">
              <p class="resultado-frase">{restaurado ? frase : 'Cargando tu perfil guardado…'}</p>
            </div>
            <TablaFactores desglose={resultado.desglose} alterno={otro?.desglose ?? null} />
            {resultado.avisos.length > 0 && (
              <ul class="avisos-calculo">
                {resultado.avisos.map((a) => (
                  <li key={a}>{a}</li>
                ))}
              </ul>
            )}
            <details>
              <summary>De dónde sale cada factor</summary>
              <ul>
                {resultado.desglose.map((d) => (
                  <li key={d.factor}>
                    {d.factor}: {d.cita}.
                  </li>
                ))}
                <li>Peso en el puntaje final: {peso.cita}</li>
              </ul>
            </details>
          </section>
        </>
      );
    }
    contenido = (
      <>
        <EmpleoElegido empleo={empleo} calculo={calculo} />
        {cuerpo}
      </>
    );
  }

  return (
    <div class="calculadora calculadora-car" data-listo={listo ? 'true' : 'false'}>
      {contenido}
    </div>
  );
}
