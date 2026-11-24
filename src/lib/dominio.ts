import { COMPONENTES_PRACTICA, type ComponentePractica } from './esquemas';
import type { Intento } from './progreso';
import { DOMINIO, EJES_REFERENCIA } from '../config/entrenamiento';

export type Dominio =
  | { estado: 'sin-datos'; preguntas: number }
  | { estado: 'con-datos'; porcentaje: number; preguntas: number };

export interface ReglasDominio {
  ventana: number;
  minimo: number;
}

/** De cada pregunta, su intento más reciente (por `instante`; en empate, el último del arreglo), del más reciente al más viejo. */
function ultimosPorPregunta(intentos: readonly Intento[]): Intento[] {
  const ultimo = new Map<string, { intento: Intento; orden: number }>();
  intentos.forEach((intento, orden) => {
    const previo = ultimo.get(intento.preguntaId);
    if (!previo || intento.instante >= previo.intento.instante) {
      ultimo.set(intento.preguntaId, { intento, orden });
    }
  });
  return [...ultimo.values()]
    .sort((a, b) => b.intento.instante - a.intento.instante || b.orden - a.orden)
    .map((x) => x.intento);
}

function resumir(recientes: readonly Intento[], reglas: ReglasDominio): Dominio {
  const tomados = recientes.slice(0, reglas.ventana);
  if (tomados.length < reglas.minimo) return { estado: 'sin-datos', preguntas: tomados.length };
  const aciertos = tomados.filter((i) => i.correcta).length;
  return {
    estado: 'con-datos',
    porcentaje: Math.round((aciertos / tomados.length) * 100),
    preguntas: tomados.length,
  };
}

/**
 * Dominio por componente (Decisión 13): porcentaje de aciertos en las `ventana` preguntas
 * distintas más recientes; cada pregunta cuenta con su respuesta más reciente y todos los modos pesan igual.
 * Los intentos de preguntas que ya no existen cuentan por su `componente`.
 */
export function calcularDominio(
  intentos: readonly Intento[],
  reglas: ReglasDominio = DOMINIO
): Record<ComponentePractica, Dominio> {
  const ultimos = ultimosPorPregunta(intentos);
  const resultado = {} as Record<ComponentePractica, Dominio>;
  for (const c of COMPONENTES_PRACTICA) {
    resultado[c] = resumir(
      ultimos.filter((i) => i.componente === c),
      reglas
    );
  }
  return resultado;
}

/**
 * Dominio por eje (Decisión 17), con la clave `"<componente>/<eje>"` y las mismas reglas.
 * Los ejes de cada pregunta salen del banco cargado; los intentos de preguntas que ya no existen se ignoran.
 */
export function calcularDominioPorEje(
  intentos: readonly Intento[],
  ejesDePregunta: ReadonlyMap<string, readonly string[]>,
  reglas: ReglasDominio = DOMINIO
): Record<string, Dominio> {
  const ultimos = ultimosPorPregunta(intentos);
  const resultado: Record<string, Dominio> = {};
  for (const c of COMPONENTES_PRACTICA) {
    for (const eje of EJES_REFERENCIA.porComponente[c]) {
      const delEje = ultimos.filter(
        (i) => i.componente === c && (ejesDePregunta.get(i.preguntaId) ?? []).includes(eje.id)
      );
      resultado[`${c}/${eje.id}`] = resumir(delEje, reglas);
    }
  }
  return resultado;
}
