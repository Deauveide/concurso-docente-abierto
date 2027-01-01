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
