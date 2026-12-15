import { test, expect } from '@playwright/test';

test('sección aprende navega a la lección de prueba escrita y muestra su estructura', async ({
  page,
}) => {
  await page.goto('./aprende/');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Aprende');

  await page.getByRole('link', { name: 'Cómo es la prueba escrita' }).click();

  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Cómo es la prueba escrita');
  await expect(page.getByText('Elaborado con: IA')).toBeVisible();

  const h2s = page.locator('article > h2');
  await expect(h2s).toHaveText([
    'Lo que dice la convocatoria de 2026',
    'Lo que mostró el concurso anterior (referencia)',
    'Cómo usa este formato la plataforma',
  ]);

  await expect(page.getByRole('link', { name: 'Sugerir corrección o aporte' })).toBeVisible();
});

test('en aprende, «qué evalúa» de un componente va antes que sus otras lecciones', async ({ page }) => {
  await page.goto('./aprende/');
  const titulos = await page.locator('main li > a').allTextContents();
  const queEvalua = titulos.indexOf('Razonamiento cuantitativo: qué evalúa y cómo prepararse');
  const atajos = titulos.indexOf('Razonamiento cuantitativo: atajos de cálculo');
  expect(queEvalua).toBeGreaterThanOrEqual(0);
  expect(atajos).toBe(queEvalua + 1);
});
