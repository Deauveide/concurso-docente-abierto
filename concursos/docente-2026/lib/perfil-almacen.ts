import { z } from 'astro/zod';
import type { PerfilAntecedentes } from './antecedentes';

export const CLAVE_PERFIL = 'cd:perfil-antecedentes:v1';

/** Perfil sin datos. Está congelado: se copia con `{ ...PERFIL_VACIO }`. */
export const PERFIL_VACIO: PerfilAntecedentes = Object.freeze({
  titulosEducacion: Object.freeze([]) as unknown as PerfilAntecedentes['titulosEducacion'],
  titulosOtrasAreas: Object.freeze([]) as unknown as PerfilAntecedentes['titulosOtrasAreas'],
  saberProQuintil: null,
  segundaLenguaB2: false,
  cursosFormacion: 0,
  aniosDocenciaRelacionada: 0,
  aniosDocenciaUniversitaria: 0,
  aniosOtrosCargosDocentes: 0,
  aniosProyectosEducativos: 0,
});

function perfilVacio(): PerfilAntecedentes {
  return { ...PERFIL_VACIO, titulosEducacion: [], titulosOtrasAreas: [] };
}

const anios = z.number().min(0);

const esquemaPerfil = z.object({
  titulosEducacion: z.array(z.enum(['licenciatura', 'especializacion', 'maestria', 'doctorado'])),
  titulosOtrasAreas: z.array(z.enum(['profesional', 'especializacion', 'maestria', 'doctorado'])),
  saberProQuintil: z.union([z.literal(1), z.literal(2), z.literal(3), z.literal(4), z.literal(5), z.null()]),
  segundaLenguaB2: z.boolean(),
  cursosFormacion: anios,
  aniosDocenciaRelacionada: anios,
  aniosDocenciaUniversitaria: anios,
  aniosOtrosCargosDocentes: anios,
  aniosProyectosEducativos: anios,
});

/** Lee el perfil guardado. Si falta, está dañado, es antiguo o el almacén está bloqueado, devuelve un perfil vacío nuevo. */
export function cargarPerfil(almacen: Pick<Storage, 'getItem'>): PerfilAntecedentes {
  try {
    const crudo = almacen.getItem(CLAVE_PERFIL);
    if (crudo === null) return perfilVacio();
    const resultado = esquemaPerfil.safeParse(JSON.parse(crudo));
    return resultado.success ? resultado.data : perfilVacio();
  } catch {
    return perfilVacio();
  }
}

/** Guarda el perfil. Si el almacén está bloqueado o lleno, no hace nada. */
export function guardarPerfil(almacen: Pick<Storage, 'setItem'>, perfil: PerfilAntecedentes): void {
  try {
    almacen.setItem(CLAVE_PERFIL, JSON.stringify(perfil));
  } catch {
    // Sin almacenamiento la calculadora sigue funcionando; solo no recuerda el perfil.
  }
}
