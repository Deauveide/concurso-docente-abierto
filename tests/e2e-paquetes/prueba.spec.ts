import { expect, test } from '@playwright/test';

// El paquete de prueba compilado en dist-prueba/: su sitio y su progreso son solo suyos.
test.describe('paquete prueba', () => {
  test.use({ serviceWorkers: 'block' });

  test('la portada muestra el nombre del paquete', async ({ page }) => {
    await page.goto('./');
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Concurso de Prueba');
  });

  test('el progreso se guarda en el almacén del paquete, no en el del docente', async ({ page }) => {
    await page.goto('./entrenar/practica/basico/');
    await expect(page.locator('.practica-contenedor')).toHaveAttribute('data-listo', 'true');

    await page.locator('input[type="radio"]').first().click();
    await page.getByRole('button', { name: 'Responder' }).click();
    await expect(page.locator('.retroalimentacion')).toBeVisible();

    const nombresBd = () =>
      page.evaluate(async () => (await indexedDB.databases()).map((bd) => bd.name ?? ''));
    await expect.poll(nombresBd).toContain('prueba-progreso');
    expect(await nombresBd()).not.toContain('cd-progreso');

    const claves = await page.evaluate(() => Object.keys(localStorage));
    for (const clave of claves) expect(clave, `clave de localStorage "${clave}"`).toMatch(/^prueba:/);
  });
});
