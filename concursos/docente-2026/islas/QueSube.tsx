import { estadoInscripcion, type VentanaInscripcion } from '@motor/lib/fechas';
import { formatearNumero } from '@motor/lib/numeros';
import { enlace } from '@motor/lib/rutas';
import { TABLA_DOCENTE_AULA, type PerfilAntecedentes } from '../lib/antecedentes';
import { accionesQueSuman, type Accion, type IdAccion } from '../lib/sumar-puntaje';

interface Props {
  perfil: PerfilAntecedentes;
  inscripcion: VentanaInscripcion;
  /** Fecha de Colombia, o null mientras carga el perfil. */
  hoy: string | null;
}

interface Textos {
  nombre: string;
  alcanza: string;
  prueba: string;
  /** Sección de la lección de antecedentes. */
  seccion: string;
}

// Documentos: Anexo Técnico, numerales 4.1.1, 4.1.2.1, 4.3, 5.1.9 y 5.1.12.
const TEXTOS: Record<IdAccion, Textos> = {
  titulo: {
    nombre: 'Un título más en educación',
    alcanza: 'Solo alcanza si ya estás por graduarte: el título debe ser de antes del cierre.',
    prueba: 'el diploma, el acta de grado o el título.',
    seccion: 'los-títulos-factores-1-2-y-3',
  },
  b2: {
    nombre: 'Certificado B2 de una segunda lengua',
    alcanza: 'Alcanza si ya tienes el nivel: presentas el examen y recibes el certificado antes del cierre.',
    prueba: 'el certificado vigente, expedido conforme a la Resolución 018035 de 2021 del Ministerio de Educación.',
    seccion: 'saber-pro-y-segunda-lengua-factor-4',
  },
  curso: {
    nombre: 'Un curso de formación continua',
    alcanza: 'Alcanza si lo terminas antes del cierre. Mira la intensidad: debe pasar de 100 horas.',
    prueba: 'el certificado con la institución, el nombre del curso, su contenido, las fechas y la intensidad.',
    seccion: 'formación-continua-factor-5',
  },
  experiencia: {
    nombre: 'Un año más de docencia escolar en el área',
    alcanza: 'Un año que empiece hoy no alcanza. Revisa que tengas certificado todo lo que ya trabajaste.',
    prueba: 'la certificación con el empleo, las funciones y las fechas.',
    seccion: 'experiencia-factor-6',
  },
};

const f = formatearNumero;
const puntos = ({ minimo, maximo }: Accion) =>
  minimo === maximo ? `${f(maximo)} puntos` : `entre ${f(minimo)} y ${f(maximo)} puntos`;

export default function QueSube({ perfil, inscripcion, hoy }: Props) {
  const cerrada = hoy !== null && estadoInscripcion(hoy, inscripcion).tipo === 'cerrada';
  const cursosQueCaben = TABLA_DOCENTE_AULA.f5.tope - Math.floor(perfil.cursosFormacion);

  return (
    <section id="que-sube" class="que-sube" aria-labelledby="que-sube-titulo">
      <h2 id="que-sube-titulo">Qué sube más tu puntaje</h2>
      {hoy === null && <p>Cargando tu perfil guardado…</p>}
      {cerrada && <p>Las inscripciones cerraron: esto ya no suma en este concurso.</p>}
      {hoy !== null && !cerrada && (
        <>
          <p>
            Lo que agregaría cada paso a tu puntaje final, sobre 100, según lo que marcaste arriba. Solo cuenta lo que
            tengas antes del cierre de inscripciones.
          </p>
          <ul>
            {accionesQueSuman(perfil).map((a) => {
              const t = TEXTOS[a.id];
              return (
                <li key={a.id}>
                  <h3>
                    {t.nombre}: {puntos(a)}
                  </h3>
                  <p>
                    {t.alcanza}
                    {a.id === 'curso' && (cursosQueCaben === 1 ? ' Te cabe 1 más.' : ` Te caben ${cursosQueCaben} más.`)}
                  </p>
                  <p>Lo prueba: {t.prueba}</p>
                  <p>
                    <a href={`${enlace('/ruta/antecedentes/')}#${t.seccion}`}>
                      Ver la regla<span class="solo-lectores">: {t.nombre}</span>
                    </a>
                  </p>
                </li>
              );
            })}
          </ul>
        </>
      )}
    </section>
  );
}
