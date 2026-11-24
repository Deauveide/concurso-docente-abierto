import { test, expect } from '@playwright/test';

test.describe('cola de revisión', () => {
  test('muestra la tabla de piezas por estado', async ({ page }) => {
    await page.goto('./revision/');
    await expect(page.getByRole('heading', { level: 1, name: 'Cola de revisión' })).toBeVisible();
    const tabla = page.getByRole('table', { name: 'Piezas por estado' });
    await expect(tabla).toBeVisible();
    await expect(tabla.getByRole('columnheader', { name: 'Borrador' })).toBeVisible();
    await expect(tabla.getByRole('columnheader', { name: 'Verificado contra la fuente' })).toBeVisible();
    await expect(tabla.getByRole('columnheader', { name: 'Revisado por docente' })).toBeVisible();
  });

  test('Acerca enlaza la cola y explica IndexedDB', async ({ page }) => {
    await page.goto('./acerca/');
    await expect(page.getByRole('link', { name: /cola de revisión/i })).toHaveAttribute(
      'href',
      '/concurso-docente-abierto/revision/',
    );
    await expect(page.getByText('IndexedDB').first()).toBeVisible();
  });
});
