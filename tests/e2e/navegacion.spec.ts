import { test, expect } from '@playwright/test';

test.describe('navegación principal', () => {
  test('ofrece Entrenar y Aprende con el prefijo del sitio', async ({ page }) => {
    await page.goto('./');
    const nav = page.getByRole('navigation', { name: 'Principal' });
    await expect(nav.getByRole('link', { name: 'Entrenar' })).toHaveAttribute('href', '/concurso-docente-abierto/entrenar/');
    await expect(nav.getByRole('link', { name: 'Aprende' })).toHaveAttribute('href', '/concurso-docente-abierto/aprende/');
  });

  test('Entrenar lleva a Mi ruta', async ({ page }) => {
    await page.goto('./');
    await page.getByRole('navigation', { name: 'Principal' }).getByRole('link', { name: 'Entrenar' }).click();
    await expect(page.getByRole('heading', { level: 1 })).toContainText('Mi ruta');
  });
});
