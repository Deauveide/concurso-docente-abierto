import { test, expect } from '@playwright/test';

test('la portada muestra el nombre del sitio', async ({ page }) => {
  await page.goto('./');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Concurso Docente Abierto');
});
