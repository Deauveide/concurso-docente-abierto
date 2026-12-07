import { defineConfig, devices } from '@playwright/test';

// E2E de los paquetes que no son el docente: el verificador compila cada uno en dist-<id>/ (y lo revisa)
// y el servidor estático lo monta bajo su base, como GitHub Pages. La publicación combinada
// (dist-publicacion/: docente en la raíz, CAR en car/) se monta bajo /concurso-docente-abierto.
const PUERTO = 4322;

export default defineConfig({
  testDir: 'tests/e2e-paquetes',
  webServer: {
    command: [
      'node scripts/verificar-paquete.mjs prueba',
      'node scripts/construir-publicacion.mjs',
      `node scripts/servir-estatico.mjs ${PUERTO} /concurso-prueba=dist-prueba /concurso-docente-abierto=dist-publicacion`,
    ].join(' && '),
    url: `http://127.0.0.1:${PUERTO}/concurso-prueba/`,
    timeout: 600_000,
    reuseExistingServer: false,
  },
  use: { baseURL: `http://127.0.0.1:${PUERTO}/concurso-prueba/` },
  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'] } }],
});
