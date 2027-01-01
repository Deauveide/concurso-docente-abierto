import { test, expect, type Page } from '@playwright/test';
import { practicar, responder, sembrarRespuestas, sinViolaciones, usarBancoDePrueba } from './ayudas';

async function abrirErrores(page: Page) {
  await page.goto('./entrenar/errores/');
  await expect(page.locator('.errores-contenedor')).toHaveAttribute('data-listo', 'true');
}

const TRES_FALLADAS = [
  { preguntaId: 'pedagogico/suelta-1', correcta: false },
  { preguntaId: 'pedagogico/rio-1', correcta: false },
  { preguntaId: 'lectura-critica/rio-2', correcta: false },
];

test.describe('mis errores', () => {
  test.use({ serviceWorkers: 'block' });

  test.beforeEach(async ({ page }) => {
    await usarBancoDePrueba(page);
  });

  test('sin errores lo dice', async ({ page }) => {
    await abrirErrores(page);
    await expect(page.getByRole('heading', { level: 1, name: 'Mis errores' })).toBeVisible();
    await expect(
      page.getByText('No tienes errores pendientes. Los que falles en cualquier modo aparecerán aquí.')
    ).toBeVisible();
    await expect(page.getByRole('button', { name: /Corregir/ })).toHaveCount(0);
  });

  test('corregir saca la pregunta de la lista', async ({ page }) => {
    await sembrarRespuestas(page, TRES_FALLADAS);
    await abrirErrores(page);
    await expect(page.getByRole('heading', { level: 2 })).toHaveText('Tienes 3 preguntas por corregir');
    const lista = page.getByRole('list', { name: 'Errores por componente' }).getByRole('listitem');
    await expect(lista).toHaveCount(2);
    await expect(lista.filter({ hasText: 'Pedagogía y normativa' })).toContainText('2 preguntas');
    await expect(lista.filter({ hasText: 'Lectura crítica' })).toContainText('1 pregunta');

    await page.getByRole('button', { name: 'Corregir las 3' }).click();
    await expect(page.getByRole('heading', { level: 2 })).toHaveText('Pregunta 1 de 3');
    await expect(page.getByRole('heading', { level: 2 })).toBeFocused();
    // La que lleva más tiempo esperando va primero.
    await expect(page.locator('article[data-pregunta="pedagogico/suelta-1"]')).toBeVisible();
    for (let n = 1; n <= 3; n++) {
      await responder(page, true);
      await page.getByRole('button', { name: n === 3 ? 'Ver resultado' : 'Siguiente pregunta' }).click();
    }
    await expect(page.getByText('Acertaste 3 de 3 preguntas.')).toBeVisible();
    await page.getByRole('button', { name: 'Volver a mis errores' }).click();
    await expect(page.getByText(/^No tienes errores pendientes/)).toBeVisible();

    await abrirErrores(page);
    await expect(page.getByText(/^No tienes errores pendientes/)).toBeVisible();
  });

  test('se puede corregir un solo componente y volver a la lista', async ({ page }) => {
    await sembrarRespuestas(page, TRES_FALLADAS);
    await abrirErrores(page);
    await page.getByRole('button', { name: 'Corregir estas 2' }).click();
    await expect(page.getByRole('heading', { level: 2 })).toHaveText('Pregunta 1 de 2');
    await responder(page, true);

    // Al recargar sigue la ronda; volver a la lista la deja con lo que falta.
    await page.reload();
    await expect(page.getByText('Sigues donde ibas.')).toBeVisible();
    await page.getByRole('button', { name: 'Volver a mis errores' }).click();
    await expect(page.getByRole('heading', { level: 2 })).toHaveText('Tienes 2 preguntas por corregir');
    await expect(page.getByRole('heading', { level: 2 })).toBeFocused();
  });

  test('de un caso sale solo la fallada, con su texto', async ({ page }) => {
    await sembrarRespuestas(page, [
      { preguntaId: 'lectura-critica/rio-1', correcta: true },
      { preguntaId: 'lectura-critica/rio-2', correcta: false },
    ]);
    await abrirErrores(page);
    await expect(page.getByRole('heading', { level: 2 })).toHaveText('Tienes 1 pregunta por corregir');
    await page.getByRole('button', { name: 'Corregir esta pregunta' }).click();
    await expect(page.getByRole('heading', { level: 2 })).toHaveText('Pregunta 1 de 1');
    await expect(page.locator('article[data-pregunta="lectura-critica/rio-2"]')).toBeVisible();
    await expect(page.getByText(/En una comunidad ribereña del Pacífico/)).toBeVisible();
  });

  test('al retomar quita las que ya se corrigieron en otra parte', async ({ page }) => {
    await sembrarRespuestas(page, [
      { preguntaId: 'pedagogico/rio-1', correcta: false },
      { preguntaId: 'pedagogico/rio-2', correcta: false },
    ]);
    await abrirErrores(page);
    await page.getByRole('button', { name: 'Corregir estas 2' }).click();
    await expect(page.locator('article[data-pregunta="pedagogico/rio-1"]')).toBeVisible();
    await responder(page, true);

    await practicar(page, 'pedagogico', true);
    await abrirErrores(page);
    await expect(page.getByText('Sigues donde ibas.')).toBeVisible();
    await expect(page.getByRole('heading', { level: 2 })).toHaveText('Pregunta 1 de 1');
    await expect(page.locator('article[data-pregunta="pedagogico/rio-1"]')).toBeVisible();
    await expect(page.getByRole('button', { name: 'Ver resultado' })).toBeVisible();
  });

  test('sin violaciones WCAG, también en la ronda', async ({ page }) => {
    await sembrarRespuestas(page, TRES_FALLADAS);
    await abrirErrores(page);
    await sinViolaciones(page);
    await page.getByRole('button', { name: 'Corregir las 3' }).click();
    await responder(page, false);
    await sinViolaciones(page);
  });
});

test.describe('mis errores sin javascript', () => {
  test.use({ javaScriptEnabled: false });

  test('sin JavaScript avisa', async ({ page }) => {
    await page.goto('./entrenar/errores/');
    expect(await page.content()).toContain('necesita JavaScript');
  });
});
