/** Lo que el sitio dice de sí mismo: nombre, dirección pública y repositorio. Sale de `paquete.json`. */
export interface SitioPaquete {
  id: string;
  nombre: string;
  nombreCorto: string;
  descripcion: string;
  concursoCorto: string;
  idioma: 'es-CO';
  repo: { owner: string; nombre: string };
  urlBase: string;
  base: string;
  colorTema: string;
}

/** El contenido de `concursos/<id>/paquete.json`: lo único que lee `astro.config.mjs`. */
export interface PaqueteJson {
  sitio: SitioPaquete;
  paginas: { patron: string; archivo: string }[];
  navegacion: { texto: string; ruta: string }[];
}

/** Todo lo propio de un concurso que el motor necesita conocer. */
export interface Paquete {
  json: PaqueteJson;
  componentes: readonly { id: string; nombre: string }[];
  otrosComponentes: readonly string[];
  areas: Readonly<Record<string, string>>;
  areaActiva: string | null;
  contextos: readonly { id: string; nombre: string }[];
  almacen: { progreso: string; prefijoClaves: string };
  prueba: { pesoEscrita: number | null; examenEstimadoInicio: string | null };
}

/** Identidad: solo fija los tipos y conserva los literales (ids, nombres de almacén). */
export function definirPaquete<const P extends Paquete>(p: P): P {
  return p;
}
