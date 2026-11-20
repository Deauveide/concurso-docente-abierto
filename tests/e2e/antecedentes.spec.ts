import { test, expect } from '@playwright/test';

test.describe('calculadora de antecedentes', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('./herramientas/antecedentes/');
    await page.evaluate(() => localStorage.clear());
    await page.reload();
    // Espera a que la isla esté hidratada y haya cargado el perfil guardado.
    await expect(page.locator('.calculadora[data-listo="true"]')).toBeAttached();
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
    await expect(page.locator('.calculadora[data-listo="true"]')).toBeAttached();
    await expect(page.getByLabel('Años de docencia universitaria')).toHaveValue('6');
    await expect(
      page.getByRole('group', { name: 'Títulos adicionales en otras áreas' }).getByLabel('Maestría'),
    ).toBeChecked();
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
