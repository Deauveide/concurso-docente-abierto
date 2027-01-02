import { z } from 'astro/zod';
import { PAQUETE } from '../paquete';
import type { PerfilCar } from './antecedentes-car';

/** El perfil de la calculadora de antecedentes y el último empleo elegido, guardados solo en el navegador. */
export const CLAVE_PERFIL_CAR = `${PAQUETE.almacen.prefijoClaves}:perfil-antecedentes:v1`;
export const CLAVE_EMPLEO_ELEGIDO = `${PAQUETE.almacen.prefijoClaves}:empleo-elegido:v1`;

/** Perfil sin datos. Está congelado: `cargarPerfilCar` devuelve copias nuevas. */
export const PERFIL_CAR_VACIO: PerfilCar = Object.freeze({
  titulos: Object.freeze([]) as unknown as PerfilCar['titulos'],
  horasEducacionInformal: 0,
  certificadosFormacionAcademica: 0,
  certificadosFormacionLaboral: 0,
  diasAdicionales: Object.freeze({ profesionalRelacionada: 0, profesional: 0, relacionada: 0, laboral: 0 }),
});

function perfilVacio(): PerfilCar {
  return { ...PERFIL_CAR_VACIO, titulos: [], diasAdicionales: { ...PERFIL_CAR_VACIO.diasAdicionales } };
}

const cantidad = z.number().min(0);

const esquemaPerfil = z.object({
  titulos: z.array(
    z.enum([
      'doctorado',
      'maestria',
      'especializacion',
      'profesional',
      'tecnologica',
      'tecnica-profesional',
      'especializacion-tecnologica',
      'especializacion-tecnica-profesional',
    ]),
  ),
  horasEducacionInformal: cantidad,
  certificadosFormacionAcademica: cantidad,
  certificadosFormacionLaboral: cantidad,
  diasAdicionales: z.object({ profesionalRelacionada: cantidad, profesional: cantidad, relacionada: cantidad, laboral: cantidad }),
});

/** Lee el perfil guardado. Si falta, está dañado, tiene otra forma o el almacén está bloqueado, devuelve uno vacío nuevo. */
export function cargarPerfilCar(almacen: Pick<Storage, 'getItem'>): PerfilCar {
  try {
    const crudo = almacen.getItem(CLAVE_PERFIL_CAR);
    if (crudo === null) return perfilVacio();
    const resultado = esquemaPerfil.safeParse(JSON.parse(crudo));
    return resultado.success ? resultado.data : perfilVacio();
  } catch {
    return perfilVacio();
  }
}

/** Guarda el perfil. Si el almacén está bloqueado o lleno, no hace nada. */
export function guardarPerfilCar(almacen: Pick<Storage, 'setItem'>, perfil: PerfilCar): void {
  try {
    almacen.setItem(CLAVE_PERFIL_CAR, JSON.stringify(perfil));
  } catch {
    // Sin almacenamiento la calculadora sigue funcionando; solo no recuerda el perfil.
  }
}

/** El número OPEC del último empleo elegido, o `null` si falta, no es un entero positivo o el almacén está bloqueado. */
export function cargarEmpleoElegido(almacen: Pick<Storage, 'getItem'>): number | null {
  try {
    const crudo = almacen.getItem(CLAVE_EMPLEO_ELEGIDO);
    if (crudo === null || !/^\d+$/.test(crudo)) return null;
    const opec = Number(crudo);
    return Number.isSafeInteger(opec) && opec > 0 ? opec : null;
  } catch {
    return null;
  }
}

/** Guarda el empleo elegido. Si el almacén está bloqueado o lleno, no hace nada. */
export function guardarEmpleoElegido(almacen: Pick<Storage, 'setItem'>, opec: number): void {
  try {
    almacen.setItem(CLAVE_EMPLEO_ELEGIDO, String(opec));
  } catch {
    // Sin almacenamiento la calculadora sigue funcionando; solo no recuerda el empleo.
  }
}

/** Olvida el empleo elegido. Si el almacén está bloqueado, no hace nada. */
export function borrarEmpleoElegido(almacen: Pick<Storage, 'removeItem'>): void {
  try {
    almacen.removeItem(CLAVE_EMPLEO_ELEGIDO);
  } catch {
    // Sin almacenamiento no hay nada que olvidar.
  }
}
