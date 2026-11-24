import { test, expect } from '@playwright/test';

test.describe('portada', () => {
  test('avisa que la CNSC no publica el cierre y explica la formación continua', async ({ page }) => {
    await page.goto('./');
    await expect(page.getByText('La CNSC aún no publica el cierre')).toBeVisible();
    await expect(page.getByText('más de 100 horas')).toBeVisible();
    await expect(page.getByText('no aclara si un curso de 4 créditos exactos cumple')).toBeVisible();
    await expect(page.getByText('conserva la fecha común de causación de los requisitos')).toBeVisible();
  });

  test('muestra la ventana de inscripción con reserva y la fuente de cada bloque', async ({ page }) => {
    await page.goto('./');
    await expect(page.getByText('del 23 de noviembre de 2026 al 15 de enero de 2027')).toBeVisible();
    await expect(page.getByText('Fuente de la ponderación y del mínimo: Acuerdo 270 de 2026, art. 13')).toBeVisible();
    await expect(page.getByRole('link', { name: 'Las etapas del concurso' })).toHaveAttribute(
      'href',
      '/concurso-docente-abierto/ruta/etapas/',
    );
  });

  test('enlaza la calculadora bajo el prefijo del sitio', async ({ page }) => {
    await page.goto('./');
    await expect(page.getByRole('link', { name: /Calculadora de antecedentes/ })).toHaveAttribute(
      'href',
      '/concurso-docente-abierto/herramientas/antecedentes/',
    );
  });

  test('enlaza el entrenamiento y Aprende', async ({ page }) => {
    await page.goto('./');
    await expect(page.getByRole('link', { name: /Entrenar para la prueba/ })).toHaveAttribute(
      'href',
      '/concurso-docente-abierto/entrenar/',
    );
    await expect(page.getByRole('link', { name: /Aprende/ }).first()).toHaveAttribute('href', '/concurso-docente-abierto/aprende/');
  });
});
