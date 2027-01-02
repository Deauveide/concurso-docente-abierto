import type { PreguntaPublica } from '../../../src/lib/banco';

/** Una pregunta mínima: la clave es siempre `a`. */
export function crearPregunta(
  id: string,
  componente: PreguntaPublica['componente'],
  caso: string | null = null,
  contextos: PreguntaPublica['contextos'] = []
): PreguntaPublica {
  return {
    id,
    titulo: id,
    componente,
    caso,
    enunciado: 'Enunciado de prueba',
    opciones: [
      { id: 'a', texto: 'A', justificacion: 'Justificación A' },
      { id: 'b', texto: 'B', justificacion: 'Justificación B' },
      { id: 'c', texto: 'C', justificacion: 'Justificación C' },
    ],
    clave: 'a',
    dificultad: 1,
    ejes: [],
    contextos,
    leccion: null,
    fuentes: [],
    procedencia: { estado: 'borrador', elaborado_con: 'ia', verificado_en: null },
  };
}
