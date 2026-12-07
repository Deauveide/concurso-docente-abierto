import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { leerPaqueteJson } from '../../src/motor/elegir-paquete.mjs';
import { rutasDelMotor } from '../../src/motor/paginas-del-motor.mjs';

const RAIZ = fileURLToPath(new URL('../../', import.meta.url));

describe('rutasDelMotor', () => {
  const docente = leerPaqueteJson('docente-2026');

  it('con entrenamiento, inyecta las 11 páginas de entrenar y aprende con sus patrones de hoy', () => {
    expect(rutasDelMotor(docente).map((r) => r.patron).sort()).toEqual(
      [
        '/entrenar/',
        '/entrenar/practica/',
        '/entrenar/practica/[componente]/',
        '/entrenar/banco/[componente].json',
        '/entrenar/tarjetas.json',
        '/entrenar/diagnostico/',
        '/entrenar/simulacro/',
        '/entrenar/repaso/',
        '/entrenar/cuestionario/',
        '/aprende/',
        '/aprende/[...slug]/',
      ].sort()
    );
  });

  it('cada página apunta a un archivo que existe en src/motor/paginas/', () => {
    for (const { entrypoint } of rutasDelMotor(docente)) {
      expect(entrypoint).toMatch(/^\.\/src\/motor\/paginas\//);
      expect(existsSync(`${RAIZ}${entrypoint}`), entrypoint).toBe(true);
    }
  });

  it('sin entrenamiento, no inyecta ninguna página', () => {
    expect(rutasDelMotor({ ...docente, capacidades: { entrenamiento: false } })).toEqual([]);
  });
});
