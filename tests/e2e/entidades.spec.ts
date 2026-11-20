import { test, expect } from '@playwright/test';

test.describe('comparador de entidades', () => {
  test('busca "tulua" sin tilde y muestra una sola entidad', async ({ page }) => {
    await page.goto('./entidades/');
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Comparador de entidades');

    await page.getByLabel('Buscar entidad').fill('tulua');

    await expect(page.locator('tbody tr')).toHaveCount(1);
    await expect(page.locator('tbody tr').filter({ hasText: 'Tuluá' })).toHaveCount(1);
    await expect(page.getByRole('status')).toHaveText(/^1 entidad · \d+ vacantes?$/);
  });

  test('ordena por entidad o por vacantes e indica el orden con aria-sort', async ({ page }) => {
    await page.goto('./entidades/');
    const entidad = page.getByRole('columnheader', { name: 'Entidad', exact: true });
    const vacantes = page.getByRole('columnheader', { name: 'Vacantes de Lengua Castellana', exact: true });
    await expect(vacantes).toHaveAttribute('aria-sort', 'descending');

    await entidad.getByRole('button').click();

    await expect(entidad).toHaveAttribute('aria-sort', 'ascending');
    await expect(vacantes).not.toHaveAttribute('aria-sort');
    const nombres = await page.getByRole('rowheader').allTextContents();
    expect(nombres).toEqual([...nombres].sort((a, b) => a.localeCompare(b, 'es')));
  });

  test('los controles están deshabilitados en el HTML estático, que ya trae la tabla', async ({ browser }) => {
    const ctx = await browser.newContext({ javaScriptEnabled: false, baseURL: test.info().project.use.baseURL });
    const page = await ctx.newPage();
    await page.goto('./entidades/');
    await expect(page.getByLabel('Buscar entidad')).toBeDisabled();
    await expect(page.getByLabel('Departamento')).toBeDisabled();
    await expect(page.getByLabel('Tipo de entidad')).toBeDisabled();
    await expect(page.locator('tbody tr').filter({ hasText: 'Tuluá' })).toHaveCount(1);
    await ctx.close();
  });
});
