import { test, expect } from '@playwright/test';

test.describe('¿A qué puedo postularme?', () => {
  test('un comunicador social ve Lengua Castellana, los cargos directivos y los lugares del Valle', async ({ page }) => {
    await page.goto('./postularme/');
    await expect(page.locator('[data-listo="true"]')).toBeVisible();
    await page.getByLabel('Nombre de tu carrera').fill('Comunicador social');

    await expect(page.locator('[data-cargo]')).toHaveCount(4);
    await expect(page.locator('.grupo-nombra [data-cargo]')).toHaveAttribute('data-cargo', 'lengua-castellana');
    await expect(page.locator('.grupo-nombra')).toContainText('«COMUNICACIÓN SOCIAL»');

    await page.getByLabel('Departamento').selectOption('Valle del Cauca');
    const tulua = page.getByRole('row').filter({ hasText: 'Tuluá' });
    await expect(tulua.getByRole('cell').nth(1)).toHaveText('3');
    await expect(tulua.getByRole('link', { name: /^Ficha/ })).toBeVisible();
  });

  test('«Ver lugares» cambia la tabla, lleva el foco y la dirección se puede compartir', async ({ page }) => {
    await page.goto('./postularme/#titulo=Arquitectura&via=profesional');
    await page.getByRole('button', { name: 'Ver lugares para Rector' }).click();
    await expect(page.getByRole('heading', { name: 'En qué lugares: Rector' })).toBeFocused();
    await page.goto('./');
    await page.goto('./postularme/#titulo=Arquitectura&via=profesional&cargo=rector');
    await expect(page.getByLabel('Nombre de tu carrera')).toHaveValue('Arquitectura');
    await expect(page.getByRole('heading', { name: 'En qué lugares: Rector' })).toBeVisible();
  });

  test('un título que no es idéntico sale aparte, con la regla del Anexo', async ({ page }) => {
    await page.goto('./postularme/#titulo=Comunicación social y periodismo&via=profesional');
    await expect(page.locator('.grupo-parecido')).toContainText('no habilita el cumplimiento del requisito');
    await expect(page.locator('.grupo-nombra')).toHaveCount(0);
  });

  test('a 375 px de ancho nada se sale de la pantalla', async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 812 });
    await page.goto('./postularme/#titulo=Comunicación social&via=profesional');
    await expect(page.locator('[data-cargo]').first()).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(375);
  });
});
