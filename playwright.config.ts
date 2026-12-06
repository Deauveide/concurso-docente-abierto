import { defineConfig, devices } from '@playwright/test';

export default defineConfig({
  testDir: 'tests/e2e',
  webServer: {
    command: 'npm run build && npm run preview -- --port 4321',
    url: 'http://localhost:4321/concurso-docente-abierto/',
    timeout: 180_000,
    // La base de arriba es la del paquete docente: se compila ese, aunque el shell exporte otro CONCURSO.
    env: { CONCURSO: 'docente-2026' },
  },
  use: { baseURL: 'http://localhost:4321/concurso-docente-abierto/' },
  projects: [
    { name: 'chromium', use: { ...devices['Desktop Chrome'] } },
    { name: 'movil', use: { ...devices['Pixel 7'] } },
  ],
});
