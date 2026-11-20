import { test, expect } from '@playwright/test';

test('la ruta lista la lección y la lección muestra su procedencia', async ({ page }) => {
  await page.goto('./ruta/');
  await page.getByRole('link', { name: 'Las etapas del concurso' }).click();

  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Las etapas del concurso');
  await expect(page.getByText('Elaborado con: IA')).toBeVisible();
  await expect(page.getByRole('link', { name: 'Sugerir corrección o aporte' })).toHaveAttribute(
    'href',
    /^https:\/\/github\.com\/Deauveide\/concurso-docente-abierto\/issues\/new\?/,
  );
  await expect(page.locator('.fuentes').getByText('Anexo').first()).toBeVisible();
  // Task 8 cambia esta aserción cuando la lección se verifique.
  await expect(page.getByRole('note', { name: 'Aviso de borrador' })).toBeVisible();

  await page.getByRole('navigation').getByRole('link', { name: 'Inicio' }).click();
  await expect(page).toHaveURL(/\/concurso-docente-abierto\/$/);
});
