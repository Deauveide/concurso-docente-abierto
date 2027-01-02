import { test, expect } from '@playwright/test';
import { sembrarRespuestas, sinViolaciones, usarBancoDePrueba } from './ayudas';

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

test('aprende agrupa los temas por componente, con convivencia después de «qué evalúa»', async ({ page }) => {
  await page.goto('./aprende/');
  await expect(page.locator('main h2')).toHaveText([
    'La prueba',
    'Lectura crítica',
    'Razonamiento cuantitativo',
    'Competencias blandas',
    'Pedagogía y normativa',
    /^Disciplinar/,
  ]);
  const blandas = page.getByRole('region', { name: 'Competencias blandas' });
  await expect(blandas.locator('li > a')).toHaveText([
    'Competencias blandas: qué evalúa y cómo prepararse',
    'Convivencia escolar y situaciones tipo I, II y III',
  ]);
  await expect(blandas.getByText('14 preguntas para practicar')).toHaveCount(1);
});

test.describe('lo que toca repasar en cada tema', () => {
  test.use({ serviceWorkers: 'block' });

  test('sale tras fallar una pregunta del tema, y sin progreso no sale', async ({ page }) => {
    const leccion = { id: 'aprende/competencias-blandas/convivencia-escolar', titulo: 'Convivencia' };
    let fallada = '';
    await usarBancoDePrueba(page, (b) => {
      if (b.componente !== 'competencias-blandas') return b;
      fallada = b.preguntas[0].id;
      return { ...b, preguntas: b.preguntas.map((p) => ({ ...p, leccion })) };
    });
    const tema = page.locator('main li').filter({ hasText: 'Convivencia escolar y situaciones' });
    const banco = page.waitForResponse('**/entrenar/banco/competencias-blandas.json');
    await page.goto('./aprende/');
    await tema.scrollIntoViewIfNeeded();
    await banco;
    await expect(page.getByText(/por repasar/)).toHaveCount(0);

    await sembrarRespuestas(page, [{ preguntaId: fallada, correcta: false }]);
    await page.goto('./aprende/');
    await tema.scrollIntoViewIfNeeded();
    await expect(tema.getByText('1 pregunta por repasar')).toBeVisible();
    await sinViolaciones(page);
  });
});
