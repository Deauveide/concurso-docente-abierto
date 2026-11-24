import { test, expect, type Page } from '@playwright/test';

/** Abre la portada y espera a que el service worker controle la página y termine el precaché. */
async function activarServiceWorker(page: Page, sufijo = '/ruta/etapas/') {
  await page.goto('./');
  await page.evaluate(async () => {
    await navigator.serviceWorker.ready;
  });
  await page.waitForFunction(() => navigator.serviceWorker.controller !== null, null, { timeout: 30_000 });
  await page.waitForFunction(
    async (sufijo) => {
      const nombres = await caches.keys();
      for (const nombre of nombres) {
        const cache = await caches.open(nombre);
        const claves = await cache.keys();
        if (claves.some((c) => c.url.endsWith(sufijo))) return true;
      }
      return false;
    },
    sufijo,
    { timeout: 30_000 },
  );
}

test('una lección abre sin conexión desde la caché del service worker', async ({ page, context }) => {
  await activarServiceWorker(page);

  await context.setOffline(true);
  await page.goto('./ruta/etapas/');
  await expect(page.getByRole('heading', { level: 1, name: 'Las etapas del concurso' })).toBeVisible();
  await context.setOffline(false);
});

test('con el service worker activo, una dirección sin barra final no muestra la portada', async ({ page, context }) => {
  // GitHub Pages redirige /entidades a /entidades/ (301); `astro preview` responde 404. Se emula la redirección:
  // solo se aplica si el service worker deja pasar la navegación a la red en vez de servir la portada.
  await context.route('**/concurso-docente-abierto/entidades', (route) =>
    route.fulfill({ status: 301, headers: { location: '/concurso-docente-abierto/entidades/' } }),
  );
  await activarServiceWorker(page);

  await page.goto('./entidades');
  await expect(page.getByRole('heading', { level: 1, name: 'Comparador de entidades' })).toBeVisible();
});

test('con el service worker activo, una página que no existe muestra la página 404', async ({ page }) => {
  await activarServiceWorker(page);

  await page.goto('./esta-pagina-no-existe/');
  await expect(page.getByRole('heading', { level: 1, name: 'Página no encontrada' })).toBeVisible();
  await expect(page.getByRole('link', { name: 'Volver a la portada' })).toHaveAttribute(
    'href',
    '/concurso-docente-abierto/',
  );
});

// Mientras el banco real esté vacío, la práctica termina su carga en «sin preguntas» y no en data-listo:
// ambos estados prueban que el banco salió de la caché; el fallo de carga es otro elemento (.error-carga).
for (const [ruta, listo] of [
  ['./entrenar/practica/lectura-critica/', '.practica-contenedor[data-listo="true"], .sin-preguntas'],
  ['./entrenar/', '.mi-ruta[data-listo="true"]'],
] as const) {
  test(`la práctica abre sin conexión con su banco: ${ruta}`, async ({ page, context }) => {
    await activarServiceWorker(page, '/entrenar/banco/lectura-critica.json');

    await context.setOffline(true);
    await page.goto(ruta);
    await expect(page.locator(listo).first()).toBeVisible();
    await expect(page.locator('.error-carga')).toHaveCount(0);
    await expect(page.getByText('No se pudieron cargar')).toHaveCount(0);
    await context.setOffline(false);
  });
}
