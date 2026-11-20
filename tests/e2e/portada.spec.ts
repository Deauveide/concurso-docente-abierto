import { test, expect } from '@playwright/test';

test.describe('portada', () => {
  test('avisa que la CNSC no publica el cierre y explica la formación continua', async ({ page }) => {
    await page.goto('./');
    await expect(page.getByText('La CNSC aún no publica el cierre')).toBeVisible();
    await expect(page.getByText('más de 100 horas')).toBeVisible();
  });

  test('enlaza la calculadora bajo el prefijo del sitio', async ({ page }) => {
    await page.goto('./');
    await expect(page.getByRole('link', { name: /Calculadora de antecedentes/ })).toHaveAttribute(
      'href',
      '/concurso-docente-abierto/herramientas/antecedentes/',
    );
  });
});
