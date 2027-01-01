import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { leerPaqueteJson } from '../../src/motor/elegir-paquete.mjs';
import { rutasDelMotor } from '../../src/motor/paginas-del-motor.mjs';

const RAIZ = fileURLToPath(new URL('../../', import.meta.url));

describe('rutasDelMotor', () => {
  const docente = leerPaqueteJson('docente-2026');

  it('con entrenamiento y sin cálculo rápido, inyecta las 12 páginas de entrenar y aprende con sus patrones de hoy', () => {
    expect(rutasDelMotor({ ...docente, capacidades: { entrenamiento: true, calculoRapido: false } }).map((r) => r.patron).sort()).toEqual(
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
        '/entrenar/errores/',
        '/aprende/',
        '/aprende/[...slug]/',
      ].sort()
    );
  });

  it('con las dos capacidades, suma la página del cálculo rápido: 13 rutas', () => {
    const rutas = rutasDelMotor({ ...docente, capacidades: { entrenamiento: true, calculoRapido: true } });
    expect(rutas).toHaveLength(13);
    expect(rutas).toContainEqual({
      patron: '/entrenar/calculo-rapido/',
      entrypoint: './src/motor/paginas/entrenar/calculo-rapido.astro',
    });
    expect(rutasDelMotor(docente)).toHaveLength(13);
  });

  it('cada página apunta a un archivo que existe en src/motor/paginas/', () => {
    for (const { entrypoint } of rutasDelMotor({ ...docente, capacidades: { entrenamiento: true, calculoRapido: true } })) {
      expect(entrypoint).toMatch(/^\.\/src\/motor\/paginas\//);
      expect(existsSync(`${RAIZ}${entrypoint}`), entrypoint).toBe(true);
    }
  });

  it('sin entrenamiento, no inyecta ninguna página', () => {
    expect(rutasDelMotor({ ...docente, capacidades: { entrenamiento: false, calculoRapido: false } })).toEqual([]);
  });
});
