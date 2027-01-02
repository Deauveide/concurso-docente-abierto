import type { LeccionPublica, PreguntaPublica } from './banco';

/** La lección que explica más de las preguntas falladas; en empate, la primera por id. Null si ninguna tiene. */
export function leccionDeFalladas(falladas: readonly PreguntaPublica[]): LeccionPublica | null {
  const cuentas = new Map<string, { leccion: LeccionPublica; cuantas: number }>();
  for (const { leccion } of falladas) {
    // Un banco guardado de una versión anterior no trae el campo.
    if (!leccion) continue;
    cuentas.set(leccion.id, { leccion, cuantas: (cuentas.get(leccion.id)?.cuantas ?? 0) + 1 });
  }
  const [primera] = [...cuentas.values()].sort(
    (a, b) => b.cuantas - a.cuantas || a.leccion.id.localeCompare(b.leccion.id)
  );
  return primera?.leccion ?? null;
}
