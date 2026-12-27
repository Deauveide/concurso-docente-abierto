import type { z } from 'astro/zod';
import type { esquemaPaqueteJson } from './esquema-paquete.mjs';

/** Lo que el sitio dice de sí mismo: nombre, dirección pública y repositorio. Sale de `paquete.json`. */
export interface SitioPaquete {
  id: string;
  nombre: string;
  nombreCorto: string;
  descripcion: string;
  concursoCorto: string;
  /** El concurso con su nombre completo, p. ej. en la descripción de la ruta. */
  concursoLargo: string;
  /** Quién hace la revisión final de una pieza (estado `revisado-por-docente`), p. ej. "docente". */
  revisor: string;
  idioma: 'es-CO';
  repo: { owner: string; nombre: string };
  urlBase: string;
  base: string;
  colorTema: string;
}

/** Lo que el paquete activa del motor. Sin entrenamiento, no hay páginas de entrenar ni de aprende. */
export interface CapacidadesPaquete {
  entrenamiento: boolean;
  /** El modo «Cálculo rápido» de /entrenar/. Exige `entrenamiento`. */
  calculoRapido: boolean;
}

/**
 * El contenido de `concursos/<id>/paquete.json`: lo único que lee `astro.config.mjs`.
 * Lo valida `esquemaPaqueteJson` (`esquema-paquete.mjs`); `_PaqueteJsonCoincide` exige que ambos digan lo mismo.
 */
export interface PaqueteJson {
  sitio: SitioPaquete;
  capacidades: CapacidadesPaquete;
  paginas: { patron: string; archivo: string }[];
  navegacion: { texto: string; ruta: string }[];
}

type Afirmar<T extends true> = T;
type Inferido = z.infer<typeof esquemaPaqueteJson>;
/** Falla en `astro check` si el tipo escrito a mano y el esquema dejan de coincidir. */
export type _PaqueteJsonCoincide = Afirmar<
  [PaqueteJson] extends [Inferido] ? ([Inferido] extends [PaqueteJson] ? true : false) : false
>;

/** Todo lo propio de un concurso que el motor necesita conocer. */
export interface Paquete {
  json: PaqueteJson;
  /** `porArea`: sus piezas declaran un área de `areas` y el banco y los nombres van por área (p. ej. el disciplinar). */
  componentes: readonly { id: string; nombre: string; porArea?: true }[];
  otrosComponentes: readonly string[];
  areas: Readonly<Record<string, string>>;
  areaActiva: string | null;
  contextos: readonly { id: string; nombre: string }[];
  almacen: { progreso: string; prefijoClaves: string };
  prueba: {
    /** Título del dominio en Mi ruta cuando no todas las pruebas que se practican son eliminatorias. */
    titulo?: string;
    pesoEscrita: number | null;
    examenEstimadoInicio: string | null;
    /** Puntaje mínimo para aprobar la prueba eliminatoria, sobre 100, y la norma que lo fija. */
    minimoAprobatorio: { puntaje: number; cita: string } | null;
  };
}

/** Identidad: solo fija los tipos y conserva los literales (ids, nombres de almacén). */
export function definirPaquete<const P extends Paquete>(p: P): P {
  return p;
}
