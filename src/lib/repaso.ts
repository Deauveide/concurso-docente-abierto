import { DefaultScheduler, Rating, type DefaultSchedulerCard, type Grade } from 'ts-fsrs';
import { fechaColombia } from './fechas';
import type { EstadoGuardado, RegistroTarjeta } from './progreso';

export type EstadoTarjeta = DefaultSchedulerCard<'FSRS-7'>;
export type Nota = 'otra-vez' | 'dificil' | 'bien' | 'facil';

export const NOTAS: readonly { nota: Nota; texto: string }[] = [
  { nota: 'otra-vez', texto: 'Otra vez' },
  { nota: 'dificil', texto: 'Difícil' },
  { nota: 'bien', texto: 'Bien' },
  { nota: 'facil', texto: 'Fácil' },
];

const GRADOS: Record<Nota, Grade> = {
  'otra-vez': Rating.Again,
  dificil: Rating.Hard,
  bien: Rating.Good,
  facil: Rating.Easy,
};

export interface Planificador {
  calificar(registro: RegistroTarjeta | undefined, nota: Nota, ahora: Date): RegistroTarjeta;
}

export async function crearPlanificador(): Promise<Planificador> {
  const fsrs = await DefaultScheduler({ version: 'FSRS-7', enableFuzz: false });

  return {
    calificar(registro, nota, ahora) {
      const grade = GRADOS[nota];
      let resultado: EstadoTarjeta;
      if (registro) {
        try {
          // El planificador valida la tarjeta guardada; una dañada lanza y se reinicia.
          resultado = fsrs.review({
            card: registro.estado as unknown as EstadoTarjeta,
            grade,
            now: ahora,
          }).card;
        } catch {
          resultado = fsrs.review({ card: fsrs.newCard({ now: ahora }), grade, now: ahora }).card;
          registro = undefined;
        }
      } else {
        resultado = fsrs.review({ card: fsrs.newCard({ now: ahora }), grade, now: ahora }).card;
      }
      return {
        estado: resultado as unknown as EstadoGuardado,
        primerRepaso: registro ? registro.primerRepaso : fechaColombia(ahora),
      };
    },
  };
}

export function tarjetasPendientes(
  ids: readonly string[],
  registros: Readonly<Record<string, RegistroTarjeta>>,
  ahora: Date,
  nuevasPorDia: number
): string[] {
  const hoy = fechaColombia(ahora);
  const vencidas: { id: string; vence: number }[] = [];
  const nuevas: string[] = [];
  let introducidasHoy = 0;

  for (const id of ids) {
    const r = registros[id];
    if (!r) {
      nuevas.push(id);
      continue;
    }
    if (r.primerRepaso === hoy) introducidasHoy++;
    const vence = r.estado.dueAt.getTime();
    if (vence <= ahora.getTime()) vencidas.push({ id, vence });
  }

  vencidas.sort((a, b) => a.vence - b.vence || a.id.localeCompare(b.id));
  const cupo = Math.max(0, nuevasPorDia - introducidasHoy);
  return [...vencidas.map((v) => v.id), ...nuevas.slice(0, cupo)];
}
