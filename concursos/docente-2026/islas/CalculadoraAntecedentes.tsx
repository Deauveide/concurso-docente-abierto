import { useEffect, useState } from 'preact/hooks';
import type { ComponentChildren } from 'preact';
import {
  rangoAntecedentes,
  type NivelEducacion,
  type NivelOtraArea,
  type PerfilAntecedentes,
} from '../lib/antecedentes';
import { CONDICIONES_FORMACION, NOTA_INTENSIDAD_FORMACION } from '../lib/formacion';
import { formatearNumero, leerNumero } from '@motor/lib/numeros';
import { fechaColombia, type VentanaInscripcion } from '@motor/lib/fechas';
import QueSube from './QueSube';
import { cargarPerfil, guardarPerfil, PERFIL_VACIO } from '../lib/perfil-almacen';

type CampoNumerico =
  | 'cursosFormacion'
  | 'aniosDocenciaRelacionada'
  | 'aniosDocenciaUniversitaria'
  | 'aniosOtrosCargosDocentes'
  | 'aniosProyectosEducativos';

type Textos = Record<CampoNumerico, string>;

const CAMPOS: CampoNumerico[] = [
  'cursosFormacion',
  'aniosDocenciaRelacionada',
  'aniosDocenciaUniversitaria',
  'aniosOtrosCargosDocentes',
  'aniosProyectosEducativos',
];

const TEXTOS_VACIOS: Textos = {
  cursosFormacion: '',
  aniosDocenciaRelacionada: '',
  aniosDocenciaUniversitaria: '',
  aniosOtrosCargosDocentes: '',
  aniosProyectosEducativos: '',
};

const MENSAJE_ERROR = 'Escribe un número mayor o igual a 0 (puedes usar coma decimal).';

// Las cinco condiciones del Anexo y del Acuerdo (../lib/formacion.ts).
const AYUDA_CURSOS = `Los cursos solo suman si ${CONDICIONES_FORMACION}. ${NOTA_INTENSIDAD_FORMACION}`;
// Anexo, numeral 4.1.2.1, literal c; el Anexo no fija la unidad del resultado ni su conversión a años.
const AYUDA_UNIVERSITARIA =
  'Si fuiste profesor de hora cátedra, cuenta solo el tiempo de los semestres que tu certificado señale de manera expresa. Si no señala sus fechas, el Anexo dice que «se sumarán las horas certificadas y se dividirá el resultado por ocho (8) para establecer el tiempo de experiencia» (numeral 4.1.2.1, literal c). El Anexo no fija en qué unidad queda ese resultado ni cómo pasarlo a años, y la calculadora no hace esa conversión: los años que escribas aquí son un supuesto tuyo.';

const NIVELES_EDUCACION: { valor: NivelEducacion; texto: string }[] = [
  { valor: 'licenciatura', texto: 'Licenciatura' },
  { valor: 'especializacion', texto: 'Especialización' },
  { valor: 'maestria', texto: 'Maestría' },
  { valor: 'doctorado', texto: 'Doctorado' },
];

const NIVELES_OTRAS_AREAS: { valor: NivelOtraArea; texto: string }[] = [
  { valor: 'profesional', texto: 'Otro título profesional' },
  { valor: 'especializacion', texto: 'Especialización' },
  { valor: 'maestria', texto: 'Maestría' },
  { valor: 'doctorado', texto: 'Doctorado' },
];

function alternar<T>(lista: readonly T[], valor: T, marcado: boolean): T[] {
  const sin = lista.filter((x) => x !== valor);
  return marcado ? [...sin, valor] : sin;
}

function textosDesde(perfil: PerfilAntecedentes): Textos {
  const t = { ...TEXTOS_VACIOS };
  for (const c of CAMPOS) t[c] = perfil[c] === 0 ? '' : formatearNumero(perfil[c]);
  return t;
}

function almacenLocal(): Storage | null {
  try {
    return localStorage;
  } catch {
    return null;
  }
}

interface CampoProps {
  campo: CampoNumerico;
  etiqueta: string;
  ayuda?: string;
  texto: string;
  invalido: boolean;
  deshabilitado: boolean;
  alCambiar: (campo: CampoNumerico, texto: string) => void;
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

export default function CalculadoraAntecedentes({ inscripcion }: { inscripcion: VentanaInscripcion }) {
  const [perfil, setPerfil] = useState<PerfilAntecedentes>({
    ...PERFIL_VACIO,
    titulosEducacion: [],
    titulosOtrasAreas: [],
  });
  const [textos, setTextos] = useState<Textos>(TEXTOS_VACIOS);
  const [invalidos, setInvalidos] = useState<Partial<Record<CampoNumerico, boolean>>>({});
  const [listo, setListo] = useState(false);

  // Se carga después del primer render para que el HTML estático y el cliente coincidan.
  useEffect(() => {
    const almacen = almacenLocal();
    if (almacen) {
      const guardado = cargarPerfil(almacen);
      setPerfil(guardado);
      setTextos(textosDesde(guardado));
    }
    setListo(true);
  }, []);

  function actualizar(siguiente: PerfilAntecedentes) {
    if (!listo) return;
    setPerfil(siguiente);
    const almacen = almacenLocal();
    if (almacen) guardarPerfil(almacen, siguiente);
  }

  function cambiarNumero(campo: CampoNumerico, texto: string) {
    setTextos((t) => ({ ...t, [campo]: texto }));
    const n = leerNumero(texto);
    setInvalidos((i) => ({ ...i, [campo]: n === null }));
    if (listo && n !== null) actualizar({ ...perfil, [campo]: n });
  }

  const { minimo, maximo } = rangoAntecedentes(perfil);
  const f = formatearNumero;
  const frase =
    minimo.total !== maximo.total
      ? `Tu puntaje de antecedentes estaría entre ${f(minimo.total)} y ${f(maximo.total)} de 100 (entre ${f(minimo.aporteAlTotal)} y ${f(maximo.aporteAlTotal)} puntos del puntaje final).`
      : `Tu puntaje de antecedentes sería ${f(minimo.total)} de 100 (${f(minimo.aporteAlTotal)} puntos del puntaje final).`;

  const campo = (c: CampoNumerico, etiqueta: string, ayuda?: string) => (
    <CampoNumero
      campo={c}
      etiqueta={etiqueta}
      ayuda={ayuda}
      texto={textos[c]}
      invalido={invalidos[c] === true}
      deshabilitado={!listo}
      alCambiar={cambiarNumero}
    />
  );

  return (
    <div class="calculadora" data-listo={listo ? 'true' : 'false'}>
      <form onSubmit={(e) => e.preventDefault()} noValidate>
        <Grupo legend="Títulos adicionales en ciencias de la educación">
          {NIVELES_EDUCACION.map((n) => (
            <label class="casilla" key={n.valor}>
              <input
                type="checkbox"
                checked={perfil.titulosEducacion.includes(n.valor)}
                disabled={!listo}
                onChange={(e) =>
                  actualizar({
                    ...perfil,
                    titulosEducacion: alternar(perfil.titulosEducacion, n.valor, e.currentTarget.checked),
                  })
                }
              />
              {n.texto}
            </label>
          ))}
        </Grupo>

        <Grupo legend="Títulos adicionales en otras áreas">
          {NIVELES_OTRAS_AREAS.map((n) => (
            <label class="casilla" key={n.valor}>
              <input
                type="checkbox"
                checked={perfil.titulosOtrasAreas.includes(n.valor)}
                disabled={!listo}
                onChange={(e) =>
                  actualizar({
                    ...perfil,
                    titulosOtrasAreas: alternar(perfil.titulosOtrasAreas, n.valor, e.currentTarget.checked),
                  })
                }
              />
              {n.texto}
            </label>
          ))}
        </Grupo>

        <Grupo legend="Resultado en Saber Pro">
          <div class="campo">
            <label for="campo-saberpro">Quintil en Saber Pro</label>
            <select
              id="campo-saberpro"
              disabled={!listo}
              value={perfil.saberProQuintil === 4 || perfil.saberProQuintil === 5 ? String(perfil.saberProQuintil) : '0'}
              onChange={(e) => {
                const v = Number(e.currentTarget.value);
                actualizar({ ...perfil, saberProQuintil: v === 4 || v === 5 ? v : null });
              }}
            >
              <option value="0">No lo sé o del 1 al 3</option>
              <option value="4">Quintil 4</option>
              <option value="5">Quintil 5</option>
            </select>
          </div>
        </Grupo>

        <Grupo legend="Segunda lengua">
          <label class="casilla">
            <input
              type="checkbox"
              checked={perfil.segundaLenguaB2}
              disabled={!listo}
              onChange={(e) => actualizar({ ...perfil, segundaLenguaB2: e.currentTarget.checked })}
            />
            Tengo certificado vigente de segunda lengua en nivel B2 o superior
          </label>
        </Grupo>

        <Grupo legend="Formación continua">
          {campo('cursosFormacion', 'Cursos de formación continua válidos', AYUDA_CURSOS)}
        </Grupo>

        <Grupo legend="Experiencia">
          {campo('aniosDocenciaRelacionada', 'Años de docencia escolar en el área')}
          {campo('aniosDocenciaUniversitaria', 'Años de docencia universitaria', AYUDA_UNIVERSITARIA)}
          {campo('aniosOtrosCargosDocentes', 'Años en otros cargos docentes')}
          {campo('aniosProyectosEducativos', 'Años en proyectos o gestión educativa')}
        </Grupo>
      </form>

      <section class="resultados" aria-labelledby="resultados-titulo">
        <h2 id="resultados-titulo">Resultado</h2>
        <div aria-live="polite" aria-atomic="true">
          <p class="resultado-frase">{listo ? frase : 'Cargando tu perfil guardado…'}</p>
        </div>
        <table>
          <caption class="solo-lectores">Puntos por factor en cada escenario</caption>
          <thead>
            <tr>
              <th scope="col">Factor</th>
              <th scope="col">Escenario bajo</th>
              <th scope="col">Escenario alto</th>
              <th scope="col">Tope</th>
            </tr>
          </thead>
          <tbody>
            {minimo.desglose.map((d, i) => (
              <tr key={d.factor}>
                <th scope="row">{d.nombre}</th>
                <td>{f(d.puntos)}</td>
                <td>{f(maximo.desglose[i].puntos)}</td>
                <td>{f(d.tope)}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <p>
          Hay dos escenarios porque la docencia universitaria cuenta como docencia relacionada o como otros cargos
          docentes, según las funciones que certifique la universidad (Anexo, 5.1.9). Los títulos adicionales de un
          mismo factor se suman hasta el tope (Anexo, 5.1).
        </p>
      </section>

      <QueSube perfil={perfil} inscripcion={inscripcion} hoy={listo ? fechaColombia(new Date()) : null} />
    </div>
  );
}
