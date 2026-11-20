import { test, expect } from '@playwright/test';

test.describe('comparador de entidades', () => {
  test('busca "tulua" sin tilde y muestra una sola entidad', async ({ page }) => {
    await page.goto('./entidades/');
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Comparador de entidades');

    await page.getByLabel('Buscar entidad').fill('tulua');

    await expect(page.locator('tbody tr')).toHaveCount(1);
    await expect(page.locator('tbody tr').filter({ hasText: 'Tuluá' })).toHaveCount(1);
    await expect(page.getByRole('status')).toHaveText(/^1 entidad · \d+ vacantes? · 1 con vacantes$/);
  });

  test('el conteo dice cuántas entidades tienen vacantes y la página explica el 0', async ({ page }) => {
    await page.goto('./entidades/');
    await expect(page.locator('.comparador')).toHaveAttribute('data-listo', 'true');
    await expect(page.getByText('Las entidades con 0 vacantes no tienen OPEC de este empleo en la modalidad abierta.')).toBeVisible();

    const conVacantes = (await page.locator('tbody td.numero').allTextContents()).filter((t) => t !== '0').length;
    const filas = await page.locator('tbody tr').count();
    await expect(page.getByRole('status')).toHaveText(
      new RegExp(`^${filas} entidades · [\\d.]+ vacantes · ${conVacantes} con vacantes$`),
    );
    expect(conVacantes).toBeLessThan(filas);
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
