import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

// El docente y el CAR comparten origen y el CAR vive dentro del alcance docente (car/). Si el motor deja que Workbox
// limpie los cachés viejos, activar el worker docente borra el precaché CAR y el CAR deja de abrir sin conexión.
// La e2e de tests/e2e-paquetes/dos-sitios.spec.ts lo prueba en el navegador, pero el CI no la corre: esta prueba
// estática lo cuida en `npm test`.
const config = readFileSync('astro.config.mjs', 'utf8');

describe('astro.config.mjs: el service worker no limpia los cachés de otro sitio', () => {
  it('generateSW configura cleanupOutdatedCaches: false', () => {
    const generateSW = config.slice(config.indexOf('generateSW:'));
    expect(config.indexOf('generateSW:')).toBeGreaterThan(-1);
    expect(generateSW).toMatch(/^\s*cleanupOutdatedCaches:\s*false\s*,?\s*$/m);
  });

  it('no hay otro valor de cleanupOutdatedCaches que lo anule', () => {
    const valores = [...config.matchAll(/^\s*cleanupOutdatedCaches:\s*([^,\s]+)/gm)].map((m) => m[1]);
    expect(valores).toEqual(['false']);
  });
});
