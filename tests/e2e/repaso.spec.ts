import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { usarBancoDePrueba } from './ayudas';
import { TARJETAS_PRUEBA } from './datos/banco-prueba';

test.describe('repaso de tarjetas', () => {
  test.use({ serviceWorkers: 'block' });

  test.beforeEach(async ({ page }) => {
    await usarBancoDePrueba(page);
  });

  async function abrir(page: import('@playwright/test').Page) {
    await page.goto('./entrenar/repaso/');
    await expect(page.locator('.repaso-contenedor')).toHaveAttribute('data-listo', 'true');
  }

  test('muestra la respuesta y califica', async ({ page }) => {
    await abrir(page);
    await expect(page.getByRole('status').filter({ hasText: 'Te quedan 3 tarjetas' })).toBeVisible();
    await page.getByRole('button', { name: 'Mostrar respuesta' }).click();
    await expect(page.getByText('¿Qué tan bien lo recordaste?')).toBeVisible();
    await page.getByRole('button', { name: 'Bien' }).click();
    await expect(page.getByRole('status').filter({ hasText: 'Te quedan 2 tarjetas' })).toBeVisible();
  });

  test('la respuesta de una tarjeta enlaza la lección de su tema', async ({ page }) => {
    const leccion = { id: 'aprende/lectura-critica/inferir', titulo: 'Inferir' };
    await page.route('**/entrenar/tarjetas.json', (route) =>
      route.fulfill({ json: TARJETAS_PRUEBA.map((t) => ({ ...t, leccion })) })
    );
    await abrir(page);
    const enlaceTema = page.getByRole('link', { name: 'Aprende este tema: Inferir' });
    await expect(enlaceTema).toHaveCount(0);
    await page.getByRole('button', { name: 'Mostrar respuesta' }).click();
    await expect(enlaceTema).toHaveAttribute('href', /\/aprende\/lectura-critica\/inferir\/$/);
  });

  test('doble toque en Bien cuenta un solo repaso', async ({ page }) => {
    await page.addInitScript(() => {
      const w = window as unknown as { __escrituras: number };
      w.__escrituras = 0;
      const put = IDBObjectStore.prototype.put;
      IDBObjectStore.prototype.put = function (this: IDBObjectStore, ...args: Parameters<typeof put>) {
        if (args[1] === 'tarjetas:v1') w.__escrituras++;
        return put.apply(this, args);
      };
    });
    await abrir(page);
    await page.getByRole('button', { name: 'Mostrar respuesta' }).click();
    await page.getByRole('button', { name: 'Bien' }).dblclick();
    await expect(page.getByRole('status').filter({ hasText: 'Te quedan 2 tarjetas' })).toBeVisible();

    // Dos repasos de la misma tarjeta calcularían el mismo estado desde el mismo registro,
    // así que lo observable es el número de escrituras a IndexedDB.
    const escrituras = await page.evaluate(
      () => (window as unknown as { __escrituras: number }).__escrituras
    );
    expect(escrituras).toBe(1);
  });

  test('lo repasado no vuelve hoy al recargar', async ({ page }) => {
    await abrir(page);
    for (let i = 0; i < 3; i++) {
      await page.getByRole('button', { name: 'Mostrar respuesta' }).click();
      await page.getByRole('button', { name: 'Fácil' }).click();
    }
    await expect(page.getByText('No tienes tarjetas pendientes por ahora')).toBeVisible();
    await page.reload();
    await expect(page.getByText('No tienes tarjetas pendientes por ahora')).toBeVisible();
    await expect(page.getByRole('link', { name: 'Ir a la práctica' })).toHaveAttribute(
      'href',
      /\/entrenar\/practica\/$/
    );
  });

  test('sin violaciones WCAG con la respuesta visible', async ({ page }) => {
    await abrir(page);
    await page.getByRole('button', { name: 'Mostrar respuesta' }).click();
    const resultado = await new AxeBuilder({ page })
      .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
      .analyze();
    expect(resultado.violations).toEqual([]);
  });
});

test.describe('repaso sin javascript', () => {
  test.use({ javaScriptEnabled: false });

  test('sin JavaScript avisa', async ({ page }) => {
    await page.goto('./entrenar/repaso/');
    expect(await page.content()).toContain('El repaso necesita JavaScript');
  });
});
