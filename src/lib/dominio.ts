import { COMPONENTES_PRACTICA, type ComponentePractica } from './esquemas';
import type { Intento, ResultadoDiagnostico } from './progreso';
import { DOMINIO, EJES_REFERENCIA } from '@concurso/entrenamiento';

export type Dominio =
  | { estado: 'sin-datos'; preguntas: number }
  | { estado: 'con-datos'; porcentaje: number; aciertos: number; preguntas: number };

export interface ReglasDominio {
  ventana: number;
  minimo: number;
}

export interface ReglasEje extends ReglasDominio {
  minimoPorEje: number;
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
    aciertos,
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
 * Dominio por eje (Decisión 17), con la clave `"<componente>/<eje>"`. Se muestra desde `minimoPorEje` preguntas,
 * o desde las que tenga el eje en el banco si son menos; con una sola no se juzga un eje.
 * Los ejes de cada pregunta salen del banco cargado; los intentos de preguntas que ya no existen se ignoran.
 */
export function calcularDominioPorEje(
  intentos: readonly Intento[],
  ejesDePregunta: ReadonlyMap<string, readonly string[]>,
  reglas: ReglasEje = DOMINIO
): Record<string, Dominio> {
  const ultimos = ultimosPorPregunta(intentos);
  const enElBanco = new Map<string, number>();
  for (const [id, ejes] of ejesDePregunta) {
    for (const eje of new Set(ejes)) {
      const clave = `${id.split('/')[0]}/${eje}`;
      enElBanco.set(clave, (enElBanco.get(clave) ?? 0) + 1);
    }
  }
  const resultado: Record<string, Dominio> = {};
  for (const c of COMPONENTES_PRACTICA) {
    for (const eje of EJES_REFERENCIA.porComponente[c]) {
      const delEje = ultimos.filter(
        (i) => i.componente === c && (ejesDePregunta.get(i.preguntaId) ?? []).includes(eje.id)
      );
      const clave = `${c}/${eje.id}`;
      const minimo = Math.max(2, Math.min(reglas.minimoPorEje, enElBanco.get(clave) ?? 0));
      resultado[clave] = resumir(delEje, { ...reglas, minimo });
    }
  }
  return resultado;
}

/**
 * Porcentaje de aciertos por componente en el diagnóstico más reciente (regla R8 de la revisión final).
 * Sirve para ordenar la práctica mientras un componente no llega al mínimo del dominio.
 *
 * Si hay un resultado guardado al terminar el diagnóstico, se usa el más reciente: es el mismo de la
 * pantalla de resultado, con las preguntas sin responder como incorrectas (R1 de los residuales).
 * Si no lo hay, o si un diagnóstico sin resultado guardado es posterior, se calcula con los intentos de
 * la sesión del último intento en modo `diagnostico`, que solo incluyen las preguntas respondidas.
 */
export function porcentajeDiagnostico(
  intentos: readonly Intento[],
  guardados: readonly ResultadoDiagnostico[] = []
): Partial<Record<ComponentePractica, number>> {
  const delDiagnostico = intentos.filter((i) => i.modo === 'diagnostico');
  const ultimo =
    delDiagnostico.length > 0
      ? delDiagnostico.reduce((a, b) => (b.instante >= a.instante ? b : a))
      : null;
  const guardado =
    guardados.length > 0 ? guardados.reduce((a, b) => (b.instante >= a.instante ? b : a)) : null;
  const resultado: Partial<Record<ComponentePractica, number>> = {};

  if (guardado && (!ultimo || guardado.instante >= ultimo.instante)) {
    for (const c of COMPONENTES_PRACTICA) {
      const fila = guardado.porComponente.find((f) => f.componente === c);
      if (fila && fila.total > 0) resultado[c] = Math.round((fila.correctas / fila.total) * 100);
    }
    return resultado;
  }

  if (!ultimo) return resultado;
  const deLaSesion = delDiagnostico.filter((i) => i.sesion === ultimo.sesion);
  for (const c of COMPONENTES_PRACTICA) {
    const delComponente = ultimosPorPregunta(deLaSesion.filter((i) => i.componente === c));
    if (delComponente.length === 0) continue;
    const aciertos = delComponente.filter((i) => i.correcta).length;
    resultado[c] = Math.round((aciertos / delComponente.length) * 100);
  }
  return resultado;
}
