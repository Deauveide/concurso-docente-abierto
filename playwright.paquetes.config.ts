import { defineConfig, devices } from '@playwright/test';

// E2E de los paquetes que no son el docente: el verificador compila cada uno en dist-<id>/ (y lo revisa)
// y el servidor estático lo monta bajo su base, como GitHub Pages.
const PUERTO = 4322;

export default defineConfig({
  testDir: 'tests/e2e-paquetes',
  webServer: {
    command: `node scripts/verificar-paquete.mjs prueba && node scripts/servir-estatico.mjs ${PUERTO} /concurso-prueba=dist-prueba`,
    url: `http://127.0.0.1:${PUERTO}/concurso-prueba/`,
    timeout: 300_000,
    reuseExistingServer: false,
  },
  use: { baseURL: `http://127.0.0.1:${PUERTO}/concurso-prueba/` },
  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'] } }],
});
