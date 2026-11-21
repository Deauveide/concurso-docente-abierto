import { test, expect } from '@playwright/test';

test('una lección abre sin conexión desde la caché del service worker', async ({ page, context }) => {
  await page.goto('./');
  await page.evaluate(async () => {
    await navigator.serviceWorker.ready;
  });
  // Espera a que el worker controle la página y a que termine el precaché.
  await page.waitForFunction(() => navigator.serviceWorker.controller !== null, null, { timeout: 30_000 });
  await page.waitForFunction(
    async () => {
      const nombres = await caches.keys();
      for (const nombre of nombres) {
        const cache = await caches.open(nombre);
        const claves = await cache.keys();
        if (claves.some((c) => c.url.endsWith('/ruta/etapas/'))) return true;
      }
      return false;
    },
    null,
    { timeout: 30_000 },
  );

  await context.setOffline(true);
  await page.goto('./ruta/etapas/');
  await expect(page.getByRole('heading', { level: 1, name: 'Las etapas del concurso' })).toBeVisible();
  await context.setOffline(false);
});
