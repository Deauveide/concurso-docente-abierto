import { test, expect } from '@playwright/test';

test('la ruta lista las lecciones en orden', async ({ page }) => {
  await page.goto('./ruta/');
  await expect(page.getByRole('main').getByRole('listitem').getByRole('link')).toHaveText([
    'Las etapas del concurso',
    'Inscripción en SIMO',
    'Cómo elegir la entidad',
    'Requisitos mínimos',
  ]);
});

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
  // La lección ya está verificada: no muestra el aviso de borrador (la prueba de componente lo cubre).
  await expect(page.getByRole('note', { name: 'Aviso de borrador' })).toHaveCount(0);
  await expect(page.getByText('Verificado contra la fuente el')).toBeVisible();

  await page.getByRole('navigation').getByRole('link', { name: 'Inicio' }).click();
  await expect(page).toHaveURL(/\/concurso-docente-abierto\/$/);
});
