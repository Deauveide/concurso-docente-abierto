import { test, expect } from '@playwright/test';

test.describe('calculadora de antecedentes', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('./herramientas/antecedentes/');
    await page.evaluate(() => localStorage.clear());
    await page.reload();
  });

  test('calcula el rango entre los dos escenarios y lo recuerda al recargar', async ({ page }) => {
    await page.getByLabel('Años de docencia universitaria').fill('6');
    await page
      .getByRole('group', { name: 'Títulos adicionales en otras áreas' })
      .getByLabel('Maestría')
      .check();
    await page.getByLabel('Quintil en Saber Pro').selectOption({ label: 'Quintil 4' });

    await expect(page.getByText('entre 31 y 39 de 100')).toBeVisible();
    await expect(page.getByText('entre 9,3 y 11,7 puntos')).toBeVisible();

    await page.reload();
    await expect(page.getByLabel('Años de docencia universitaria')).toHaveValue('6');
    await expect(
      page.getByRole('group', { name: 'Títulos adicionales en otras áreas' }).getByLabel('Maestría'),
    ).toBeChecked();
  });

  test('los controles están deshabilitados en el HTML estático, antes de cargar el perfil', async ({ browser }) => {
    const ctx = await browser.newContext({ javaScriptEnabled: false, baseURL: test.info().project.use.baseURL });
    const page = await ctx.newPage();
    await page.goto('./herramientas/antecedentes/');
    await expect(page.getByLabel('Años de docencia universitaria')).toBeDisabled();
    await expect(page.getByLabel('Quintil en Saber Pro')).toBeDisabled();
    // Chromium con JavaScript desactivado por CDP no pinta <noscript>; se comprueba que el aviso viene en el HTML.
    expect(await page.content()).toMatch(/<noscript>.*La calculadora necesita JavaScript/s);
    await ctx.close();
  });

  test('rechaza texto que no es número y acepta la coma decimal', async ({ page }) => {
    const campo = page.getByLabel('Años de docencia universitaria');
    await campo.fill('abc');
    await expect(page.getByText('Escribe un número mayor o igual a 0')).toBeVisible();
    await expect(campo).toHaveAttribute('aria-invalid', 'true');

    await campo.fill('2,5');
    await expect(campo).not.toHaveAttribute('aria-invalid', 'true');
    await expect(page.getByText('Escribe un número mayor o igual a 0')).toHaveCount(0);
    await expect(campo).toHaveValue('2,5');
  });
});
