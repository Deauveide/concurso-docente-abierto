import { calcularAntecedentes, type NivelEducacion, type PerfilAntecedentes, type Supuestos } from './antecedentes';

export type IdAccion = 'titulo' | 'b2' | 'curso' | 'experiencia';

/** Lo que una acción agrega al puntaje final, en puntos. Es un rango si depende del título o de los supuestos. */
export interface Accion {
  id: IdAccion;
  minimo: number;
  maximo: number;
}

const SUPUESTOS: Supuestos[] = [{ docenciaUniversitaria: 'relacionada' }, { docenciaUniversitaria: 'otros-cargos' }];
const NIVELES: NivelEducacion[] = ['licenciatura', 'especializacion', 'maestria', 'doctorado'];

/** Lo que todavía puede sumar esa persona. Recalcula con cada cambio y resta, así que los topes salen solos. */
export function accionesQueSuman(perfil: PerfilAntecedentes): Accion[] {
  const accion = (id: IdAccion, variantes: PerfilAntecedentes[]): Accion => {
    const sumas = variantes.flatMap((v) =>
      SUPUESTOS.map((s) => {
        const resta = calcularAntecedentes(v, s).aporteAlTotal - calcularAntecedentes(perfil, s).aporteAlTotal;
        return Math.round(resta * 100) / 100;
      }),
    );
    return { id, minimo: Math.min(...sumas), maximo: Math.max(...sumas) };
  };

  const faltan = NIVELES.filter((n) => !perfil.titulosEducacion.includes(n));
  const alcanzables = [
    faltan.length > 0 && accion('titulo', faltan.map((n) => ({ ...perfil, titulosEducacion: [...perfil.titulosEducacion, n] }))),
    !perfil.segundaLenguaB2 && accion('b2', [{ ...perfil, segundaLenguaB2: true }]),
    accion('curso', [{ ...perfil, cursosFormacion: perfil.cursosFormacion + 1 }]),
  ]
    .filter((a) => a !== false)
    .sort((a, b) => b.maximo - a.maximo);
  // Va al final: un año de experiencia ya no se completa antes del cierre.
  const experiencia = accion('experiencia', [
    { ...perfil, aniosDocenciaRelacionada: perfil.aniosDocenciaRelacionada + 1 },
  ]);
  return [...alcanzables, experiencia].filter((a) => a.maximo > 0);
}
