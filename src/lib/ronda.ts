import { barajar } from './azar';
import type { BancoComponente, PreguntaPublica } from './banco';
import { COMPONENTES_PRACTICA, type ComponentePractica, type Contexto } from './esquemas';
import { estaVencida, memoriaDe, type Memoria, type MemoriaPregunta } from './memoria';
import { agruparEnUnidades, filtrarPorContexto, ordenarParaPractica } from './seleccion';

export type TamanoRonda = number | 'todas';

type Grupo = 'fallada' | 'vencida' | 'nueva' | 'al-dia';
interface Candidata {
  grupo: Grupo;
  /** Ordena dentro del grupo, de menor a mayor. */
  orden: number;
  preguntas: PreguntaPublica[];
}

/** Lo que una pregunta tiene por hacer: se falló, ya le toca o nunca se respondió. */
function pendiente(m: MemoriaPregunta): boolean {
  return m.estado !== 'repaso' || estaVencida(m);
}

/** Una suelta o un caso con lo que tenga pendiente; si no tiene nada pendiente, el caso completo. */
function clasificar(todas: PreguntaPublica[], memoria: Memoria): Candidata {
  const conPendientes = todas.filter((p) => pendiente(memoriaDe(memoria, p.id)));
  const preguntas = conPendientes.length > 0 ? conPendientes : todas;
  const estados = preguntas.map((p) => memoriaDe(memoria, p.id));

  const falladas = estados.flatMap((m) => (m.estado === 'fallada' ? [m.instante] : []));
  if (falladas.length > 0) return { grupo: 'fallada', orden: Math.min(...falladas), preguntas };

  const repasos = estados.flatMap((m) => (m.estado === 'repaso' ? [m] : []));
  const atrasos = repasos.filter(estaVencida).map((m) => m.atraso);
  if (atrasos.length > 0) return { grupo: 'vencida', orden: -Math.max(...atrasos), preguntas };

  if (repasos.length === 0) return { grupo: 'nueva', orden: 0, preguntas };
  return { grupo: 'al-dia', orden: Math.min(...repasos.map((m) => m.instante)), preguntas };
}

/**
 * Las preguntas de una ronda de práctica. Hasta la mitad son falladas (las más antiguas) y vencidas (las más
 * atrasadas); después van nuevas al azar y, si falta, lo demás: pendientes y las que llevan más sin verse.
 * Un caso es una sola unidad y la que no cabe se salta, así que la ronda puede salir más corta que `tamano`.
 * Con `'todas'`, el banco completo.
 */
export function armarRonda(e: {
  banco: BancoComponente;
  memoria: Memoria;
  tamano: TamanoRonda;
  contexto?: Contexto;
  azar: () => number;
}): PreguntaPublica[] {
  const { banco, memoria, tamano, contexto, azar } = e;
  if (tamano === 'todas') return ordenarParaPractica(banco, azar, contexto);

  const candidatas = agruparEnUnidades(filtrarPorContexto(banco, contexto)).map((u) => clasificar(u.preguntas, memoria));
  const grupo = (g: Grupo) => candidatas.filter((c) => c.grupo === g).sort((a, b) => a.orden - b.orden);
  const pendientes = [...grupo('fallada'), ...grupo('vencida')];

  const elegidas = new Set<Candidata>();
  let cuantas = 0;
  const agregar = (lista: readonly Candidata[], tope: number) => {
    for (const c of lista) {
      if (elegidas.has(c) || cuantas + c.preguntas.length > tope) continue;
      elegidas.add(c);
      cuantas += c.preguntas.length;
    }
  };

  // La más urgente entra aunque su caso pase de la mitad: si no, lo fallado en un caso largo no volvería.
  agregar(pendientes.slice(0, 1), tamano);
  agregar(pendientes, Math.ceil(tamano / 2));
  agregar(barajar(grupo('nueva'), azar), tamano);
  agregar(pendientes, tamano);
  agregar(grupo('al-dia'), tamano);

  return barajar([...elegidas], azar).flatMap((c) => c.preguntas);
}

/**
 * Las preguntas que se practican dentro de una lección. Se eligen una por una y no por caso, porque un caso
 * largo nunca cabría: falladas (la más antigua primero), vencidas (la más atrasada primero), nuevas y al día
 * (la que lleva más sin verse). Las nuevas salen del mismo caso si alguno alcanza, para no leer varios.
 * Las del mismo caso quedan juntas y en orden de id.
 */
export function armarRondaDeLeccion(e: {
  preguntas: readonly PreguntaPublica[];
  memoria: Memoria;
  cuantas: number;
  azar: () => number;
}): PreguntaPublica[] {
  const falladas: { p: PreguntaPublica; orden: number }[] = [];
  const vencidas: typeof falladas = [];
  const alDia: typeof falladas = [];
  const nuevas = new Map<string, PreguntaPublica[]>();
  const grupoDe = (p: PreguntaPublica) => p.caso ?? p.id;
  for (const p of e.preguntas) {
    const m = memoriaDe(e.memoria, p.id);
    if (m.estado === 'nueva') nuevas.set(grupoDe(p), [...(nuevas.get(grupoDe(p)) ?? []), p]);
    else if (m.estado === 'fallada') falladas.push({ p, orden: m.instante });
    else if (estaVencida(m)) vencidas.push({ p, orden: -m.atraso });
    else alDia.push({ p, orden: m.instante });
  }
  const enOrden = (lista: typeof falladas) => lista.sort((a, b) => a.orden - b.orden).map((x) => x.p);
  const casosNuevos = barajar([...nuevas.values()], e.azar);
  const alcanzan = casosNuevos.filter((c) => c.length >= e.cuantas);
  const noAlcanzan = casosNuevos.filter((c) => c.length < e.cuantas);

  const elegidas = [
    ...enOrden(falladas),
    ...enOrden(vencidas),
    ...[...alcanzan, ...noAlcanzan].flat(),
    ...enOrden(alDia),
  ].slice(0, e.cuantas);

  const grupos = new Map<string, PreguntaPublica[]>();
  for (const p of elegidas) grupos.set(grupoDe(p), [...(grupos.get(grupoDe(p)) ?? []), p]);
  return [...grupos.values()].flatMap((g) => g.sort((a, b) => a.id.localeCompare(b.id)));
}

function falladasDe(banco: BancoComponente, memoria: Memoria): { pregunta: PreguntaPublica; instante: number }[] {
  return agruparEnUnidades(banco)
    .flatMap((u) => u.preguntas)
    .flatMap((pregunta) => {
      const m = memoriaDe(memoria, pregunta.id);
      return m.estado === 'fallada' ? [{ pregunta, instante: m.instante }] : [];
    });
}

/** Las falladas que siguen en el banco, de un componente o de todos, desde la que lleva más tiempo esperando. */
export function armarRondaDeErrores(
  bancos: readonly BancoComponente[],
  memoria: Memoria,
  componente: ComponentePractica | null
): PreguntaPublica[] {
  return bancos
    .filter((b) => componente === null || b.componente === componente)
    .flatMap((b) => falladasDe(b, memoria))
    .sort((a, b) => a.instante - b.instante)
    .map((f) => f.pregunta);
}

/** Cuántas preguntas falladas del banco tiene cada componente. */
export function contarErrores(
  bancos: readonly BancoComponente[],
  memoria: Memoria
): Record<ComponentePractica, number> {
  const cuenta = Object.fromEntries(COMPONENTES_PRACTICA.map((c) => [c, 0])) as Record<ComponentePractica, number>;
  for (const b of bancos) cuenta[b.componente] = falladasDe(b, memoria).length;
  return cuenta;
}
