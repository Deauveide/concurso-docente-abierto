import type { PreguntaPublica } from './banco';

export type EstadoPractica =
  | { fase: 'preguntando'; indice: number; elegida: string | null; aciertos: number }
  | { fase: 'respondida'; indice: number; elegida: string; correcta: boolean; aciertos: number }
  | { fase: 'terminada'; aciertos: number; total: number };

export type AccionPractica =
  | { tipo: 'elegir'; opcion: string }
  | { tipo: 'responder' }
  | { tipo: 'siguiente' };

export interface PasoPractica {
  estado: EstadoPractica;
  respuesta: { preguntaId: string; opcion: string; correcta: boolean } | null;
}

export const ESTADO_INICIAL_PRACTICA: EstadoPractica = {
  fase: 'preguntando',
  indice: 0,
  elegida: null,
  aciertos: 0,
};

export function pasoPractica(
  estado: EstadoPractica,
  accion: AccionPractica,
  preguntas: readonly PreguntaPublica[]
): PasoPractica {
  if (estado.fase === 'preguntando') {
    if (accion.tipo === 'elegir') {
      return {
        estado: { ...estado, elegida: accion.opcion },
        respuesta: null,
      };
    }
    if (accion.tipo === 'responder' && estado.elegida !== null) {
      const p = preguntas[estado.indice];
      if (!p) return { estado, respuesta: null };
      const correcta = estado.elegida === p.clave;
      const aciertos = estado.aciertos + (correcta ? 1 : 0);
      return {
        estado: {
          fase: 'respondida',
          indice: estado.indice,
          elegida: estado.elegida,
          correcta,
          aciertos,
        },
        respuesta: {
          preguntaId: p.id,
          opcion: estado.elegida,
          correcta,
        },
      };
    }
    return { estado, respuesta: null };
  }

  if (estado.fase === 'respondida') {
    if (accion.tipo === 'siguiente') {
      const proximo = estado.indice + 1;
      if (proximo >= preguntas.length) {
        return {
          estado: {
            fase: 'terminada',
            aciertos: estado.aciertos,
            total: preguntas.length,
          },
          respuesta: null,
        };
      }
      return {
        estado: {
          fase: 'preguntando',
          indice: proximo,
          elegida: null,
          aciertos: estado.aciertos,
        },
        respuesta: null,
      };
    }
    return { estado, respuesta: null };
  }

  return { estado, respuesta: null };
}
