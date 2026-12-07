import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import { PUBLICACION, planDePublicacion, revisarColisiones } from '../../scripts/construir-publicacion.mjs';
import { leerPaqueteJson } from '../../src/motor/elegir-paquete.mjs';

const basesReales = () =>
  PUBLICACION.map(({ id }) => ({ id, base: leerPaqueteJson(id).sitio.base as string }));

describe('planDePublicacion', () => {
  it('con las bases reales, el docente va a la raíz y el CAR a car/', () => {
    expect(planDePublicacion(basesReales())).toEqual([
      { id: 'docente-2026', outDir: 'dist-docente-2026', destino: 'dist-publicacion' },
      { id: 'car-2026', outDir: 'dist-car-2026', destino: 'dist-publicacion/car' },
    ]);
  });

  it('un paquete cuya base no es la de la raíz más su subruta lanza con el id y las dos bases', () => {
    const paquetes = basesReales().map((p) => (p.id === 'car-2026' ? { ...p, base: '/car' } : p));
    expect(() => planDePublicacion(paquetes)).toThrow(/car-2026/);
    expect(() => planDePublicacion(paquetes)).toThrow('"/car"');
    expect(() => planDePublicacion(paquetes)).toThrow('"/concurso-docente-abierto/car"');
  });

  it('un paquete de la publicación sin base declarada lanza con su id', () => {
    const paquetes = basesReales().filter((p) => p.id !== 'car-2026');
    expect(() => planDePublicacion(paquetes)).toThrow(/car-2026/);
  });
});

describe('revisarColisiones', () => {
  let carpeta: string | undefined;
  afterEach(() => {
    if (carpeta) rmSync(carpeta, { recursive: true, force: true });
    carpeta = undefined;
  });

  it('una salida raíz que ya trae car/ da un motivo', () => {
    carpeta = mkdtempSync(join(tmpdir(), 'publicacion-'));
    writeFileSync(join(carpeta, 'index.html'), '<h1>Raíz</h1>');
    mkdirSync(join(carpeta, 'car'));
    const motivos = revisarColisiones(carpeta, ['car']);
    expect(motivos).toHaveLength(1);
    expect(motivos[0]).toContain('car');
  });

  it('una salida raíz sin la subruta no da motivos', () => {
    carpeta = mkdtempSync(join(tmpdir(), 'publicacion-'));
    writeFileSync(join(carpeta, 'index.html'), '<h1>Raíz</h1>');
    expect(revisarColisiones(carpeta, ['car'])).toEqual([]);
  });
});
