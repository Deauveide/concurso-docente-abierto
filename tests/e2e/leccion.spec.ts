import { test, expect, type Page } from '@playwright/test';
import { abrirPractica, intentosGuardados, responder, sinViolaciones, usarBancoDePrueba } from './ayudas';

const ID = 'aprende/competencias-blandas/convivencia-escolar';
const LECCION = { id: ID, titulo: 'Convivencia escolar y situaciones tipo I, II y III' };

async function abrirLeccion(page: Page): Promise<void> {
  await page.goto(`./${ID}/`);
  await expect(page.locator('.practica-leccion')).toHaveAttribute('data-listo', 'true');
}

test.describe('practicar dentro de la lección', () => {
  test.use({ serviceWorkers: 'block' });

  test.beforeEach(async ({ page }) => {
    await usarBancoDePrueba(page, (b) => ({
      ...b,
      preguntas: b.preguntas.map((p) => ({ ...p, leccion: p.componente === 'competencias-blandas' ? LECCION : null })),
    }));
  });

  test('lo que se responde queda guardado como práctica', async ({ page }) => {
    await abrirLeccion(page);
    await responder(page, true);
    await expect.poll(async () => (await intentosGuardados(page)).length).toBe(1);
    const [intento] = await intentosGuardados(page);
    expect(intento).toMatchObject({ modo: 'practica', componente: 'competencias-blandas', correcta: true });
  });

  test('al abrir, la página se queda arriba y nadie toma el foco', async ({ page }) => {
    await abrirLeccion(page);
    expect(await page.evaluate(() => [document.activeElement?.tagName, window.scrollY])).toEqual(['BODY', 0]);
  });

  test('no toca la ronda de práctica que quedó a medias', async ({ page }) => {
    await abrirPractica(page, 'competencias-blandas');
    await responder(page, true);
    const guardado = () => page.evaluate(() => JSON.stringify(Object.entries({ ...localStorage }).filter(([k]) => k.includes('ronda'))));
    const antes = await guardado();
    expect(antes).toContain('competencias-blandas');

    await abrirLeccion(page);
    for (const boton of ['Siguiente pregunta', 'Siguiente pregunta', 'Ver resultado']) {
      await responder(page, true);
      await page.getByRole('button', { name: boton }).click();
    }
    await expect(page.getByRole('heading', { name: 'Resultado de la ronda' })).toBeVisible();
    expect(await guardado()).toBe(antes);
  });

  test('con todas acertadas sigue ofreciendo tres', async ({ page }) => {
    await abrirLeccion(page);
    for (const boton of ['Siguiente pregunta', 'Siguiente pregunta', 'Ver resultado']) {
      await responder(page, true);
      await page.getByRole('button', { name: boton }).click();
    }
    await page.getByRole('button', { name: 'Otra ronda' }).click();
    await expect(page.getByRole('heading', { name: 'Pregunta 1 de 3' })).toBeFocused();
    await abrirLeccion(page);
    await expect(page.getByRole('heading', { name: 'Pregunta 1 de 3' })).toBeVisible();
  });

  test('al fallar no se enlaza a sí misma', async ({ page }) => {
    await abrirLeccion(page);
    await responder(page, false);
    await expect(page.getByText('Incorrecto. La respuesta correcta es la')).toBeVisible();
    await expect(page.getByRole('link', { name: /Aprende este tema/ })).toHaveCount(0);
  });

  test('sin violaciones WCAG y sin desborde a 375 px', async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 812 });
    await abrirLeccion(page);
    await responder(page, false);
    await sinViolaciones(page);
    expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBe(0);
  });
});

test.describe('sin JavaScript', () => {
  test.use({ javaScriptEnabled: false });

  test('la lección ofrece la práctica del componente', async ({ page }) => {
    await page.goto(`./${ID}/`);
    await expect(page.locator('.aviso-sin-js').getByRole('link', { name: /práctica de Competencias blandas/ })).toHaveAttribute(
      'href',
      /\/entrenar\/practica\/competencias-blandas\/$/
    );
  });
});
