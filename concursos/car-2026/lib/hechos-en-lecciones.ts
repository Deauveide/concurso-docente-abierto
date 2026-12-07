import type { Hecho } from '../hechos';

/** Un hecho de `HECHOS_CAR` nombrado en un texto, con su ruta de claves (`pruebasPorGrupo.sin-experiencia`). */
export interface HechoNombrado {
  ruta: string;
  hecho: Hecho<unknown>;
}

const REFERENCIA = /HECHOS_CAR((?:\.[A-Za-z_$][\w$]*|\[\s*['"][^'"]+['"]\s*\])+)/g;
const CLAVE = /\.([A-Za-z_$][\w$]*)|\[\s*['"]([^'"]+)['"]\s*\]/g;

function esHecho(x: unknown): x is Hecho<unknown> {
  return typeof x === 'object' && x !== null && 'valor' in x && 'cita' in x && 'fuentes' in x && 'verificado' in x;
}

/** Las claves de cada `HECHOS_CAR.a.b['c']` del texto, en orden y sin repetir la cadena completa. */
function cadenas(texto: string): string[][] {
  const vistas = new Set<string>();
  const res: string[][] = [];
  for (const [, cola] of texto.matchAll(REFERENCIA)) {
    if (vistas.has(cola)) continue;
    vistas.add(cola);
    res.push([...cola.matchAll(CLAVE)].map((m) => m[1] ?? m[2]));
  }
  return res;
}

/**
 * Sigue las claves desde la raíz hasta el primer hecho (`opec.valor.empleos` se detiene en `opec`).
 * Devuelve la ruta hasta ese hecho, o `null` con la ruta completa si las claves no llegan a ninguno.
 */
function seguir(raiz: unknown, claves: string[]): { ruta: string; hecho: Hecho<unknown> | null } {
  let actual: unknown = raiz;
  for (let i = 0; i < claves.length; i++) {
    if (typeof actual !== 'object' || actual === null || !(claves[i] in actual)) break;
    actual = (actual as Record<string, unknown>)[claves[i]];
    if (esHecho(actual)) return { ruta: claves.slice(0, i + 1).join('.'), hecho: actual };
  }
  return { ruta: claves.join('.'), hecho: null };
}

/**
 * Los hechos de `raiz` (HECHOS_CAR) que nombra un texto, sin repetir, y las referencias que no llegan a ninguno.
 * Una lección que nombra un hecho sin verificar debe mostrarlo como provisional (spec §6.3.1).
 */
export function hechosDelTexto(raiz: unknown, texto: string): { resueltos: HechoNombrado[]; sinResolver: string[] } {
  const resueltos = new Map<string, Hecho<unknown>>();
  const sinResolver: string[] = [];
  for (const claves of cadenas(texto)) {
    const { ruta, hecho } = seguir(raiz, claves);
    if (hecho) resueltos.set(ruta, hecho);
    else if (!sinResolver.includes(ruta)) sinResolver.push(ruta);
  }
  return { resueltos: [...resueltos].map(([ruta, hecho]) => ({ ruta, hecho })), sinResolver };
}
