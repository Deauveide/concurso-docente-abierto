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

    const conVacantes = (await page.locator('tbody td.vacantes-2026').allTextContents()).filter((t) => t !== '0').length;
    const filas = await page.locator('tbody tr').count();
    await expect(page.getByRole('status')).toHaveText(
      new RegExp(`^${filas} entidades · [\\d.]+ vacantes · ${conVacantes} con vacantes$`),
    );
    expect(conVacantes).toBeLessThan(filas);
  });

  test('ordena por entidad o por vacantes e indica el orden con aria-sort', async ({ page }) => {
    await page.goto('./entidades/');
    const entidad = page.getByRole('columnheader', { name: 'Entidad', exact: true });
    const vacantes = page.getByRole('columnheader', { name: 'Vacantes 2026', exact: true });
    await expect(vacantes).toHaveAttribute('aria-sort', 'descending');

    await entidad.getByRole('button').click();

    await expect(entidad).toHaveAttribute('aria-sort', 'ascending');
    await expect(vacantes).not.toHaveAttribute('aria-sort');
    const nombres = await page.locator('tbody .nombre-entidad').allTextContents();
    expect(nombres).toEqual([...nombres].sort((a, b) => a.localeCompare(b, 'es')));
  });

  test('los controles están deshabilitados en el HTML estático, que ya trae la tabla', async ({ browser }) => {
    const ctx = await browser.newContext({ javaScriptEnabled: false, baseURL: test.info().project.use.baseURL });
    const page = await ctx.newPage();
    await page.goto('./entidades/');
    await expect(page.getByLabel('Buscar entidad')).toBeDisabled();
    await expect(page.getByLabel('Departamento')).toBeDisabled();
    await expect(page.getByLabel('Tipo de entidad')).toBeDisabled();
    const tulua = page.locator('tbody tr').filter({ hasText: 'Tuluá' });
    await expect(tulua).toContainText('64,94');
    await expect(tulua).toContainText('59,68');
    await ctx.close();
  });

  test('muestra el último puntaje de 2022 por zona, con sus avisos', async ({ page }) => {
    await page.goto('./entidades/');
    const tulua = page.locator('tbody tr').filter({ hasText: 'Tuluá' });
    await expect(tulua.locator('.puntaje-zona')).toHaveText([/No rural\s*64,94/, /Rural\s*59,68/]);
    await expect(page.getByText('Es una foto del concurso de 2022, no un pronóstico.')).toBeVisible();
    await expect(page.getByText('no compares un puntaje rural con uno no rural')).toBeVisible();
  });

  test('no se puede ordenar por puntaje: solo por entidad o por vacantes de 2026', async ({ page }) => {
    await page.goto('./entidades/');
    await expect(page.getByRole('columnheader')).toHaveCount(4);
    await expect(page.getByRole('columnheader').getByRole('button')).toHaveText([/^Entidad/, /^Vacantes 2026/]);
  });

  test('en un celular de 375 px la tabla no se desliza de lado', async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 800 });
    await page.goto('./entidades/');
    const sobra = await page.locator('.comparador .tabla-desplazable').evaluate((e) => e.scrollWidth - e.clientWidth);
    expect(sobra).toBeLessThanOrEqual(0);
  });

  test('la ficha trae los dos puntajes, sus vacantes y los pesos de cada concurso', async ({ page }) => {
    await page.goto('./entidades/tulua/');
    const seccion = page.getByRole('region', { name: 'El concurso de 2022 en esta entidad' });
    await expect(seccion.getByRole('row', { name: /^No rural/ })).toContainText('64,94');
    await expect(seccion.getByRole('row', { name: /^No rural/ })).toContainText('9');
    await expect(seccion.getByRole('row', { name: /^Rural/ })).toContainText('59,68');
    await expect(seccion.getByRole('row', { name: /^Valoración de antecedentes/ })).toHaveText(/20 %\s*20 %\s*30 %/);
    await expect(seccion.getByText('no un pronóstico')).toBeVisible();
  });
});
