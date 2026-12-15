import { test, expect, type Page } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { EJES_REFERENCIA, FORMATO_PRUEBA, FORMATO_SIMULACRO } from '@concurso/entrenamiento';
import { usarBancoDePrueba } from './ayudas';

// El banco de prueba da 3 preguntas por componente: 15 en total.
const TOTAL = 15;

async function abrir(page: Page, ruta: string) {
  await page.goto(ruta);
  await expect(page.locator('.prueba-contenedor')).toHaveAttribute('data-listo', 'true');
}

async function responderTodas(page: Page, total: number) {
  for (let i = 1; i <= total; i++) {
    await expect(page.getByRole('heading', { level: 2, name: `Pregunta ${i} de ${total}` })).toBeVisible();
    await page.locator('article[data-pregunta] input[type="radio"]').first().check();
    if (i < total) await page.getByRole('button', { name: 'Siguiente' }).click();
  }
}

async function sinViolaciones(page: Page) {
  const resultado = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
    .analyze();
  expect(resultado.violations).toEqual([]);
}

/** Lee los intentos guardados en IndexedDB (la misma base que usa progreso.ts). */
async function intentosGuardados(page: Page): Promise<{ modo: string; sesion?: string }[]> {
  return page.evaluate(
    () =>
      new Promise((resolve, reject) => {
        const pedido = indexedDB.open('cd-progreso');
        pedido.onerror = () => reject(pedido.error);
        pedido.onsuccess = () => {
          const bd = pedido.result;
          const lectura = bd.transaction('datos').objectStore('datos').get('intentos:v1');
          lectura.onsuccess = () => resolve(lectura.result ?? []);
          lectura.onerror = () => reject(lectura.error);
        };
      })
  );
}

test.describe('diagnóstico y simulacro', () => {
  test.use({ serviceWorkers: 'block' });

  test.beforeEach(async ({ page }) => {
    await usarBancoDePrueba(page);
  });

  test('el diagnóstico completo muestra el resultado por componente', async ({ page }) => {
    await abrir(page, './entrenar/diagnostico/');
    await expect(
      page.getByText(
        'El diagnóstico tiene hasta 6 preguntas por componente, de fácil a difícil, sin tiempo límite. Al final verás tu punto de partida en cada componente.'
      )
    ).toBeVisible();
    await page.getByRole('button', { name: 'Empezar el diagnóstico' }).click();
    await expect(page.getByRole('timer')).toHaveCount(0);

    await responderTodas(page, TOTAL);
    await page.getByRole('button', { name: 'Terminar y calificar' }).click();

    await expect(page.getByRole('heading', { level: 2, name: 'Resultado' })).toBeVisible();
    const tabla = page.getByRole('table', { name: 'Resultado por componente' });
    await expect(tabla.getByRole('columnheader')).toHaveText([
      'Componente',
      'Correctas',
      'Sin responder',
      'Porcentaje',
    ]);
    await expect(tabla.locator('tbody tr')).toHaveCount(5);

    // Debajo, la tabla por eje: el banco de prueba usa 8 ejes (1 + 2 + 2 + 2 + 1).
    await expect(page.getByRole('heading', { level: 3, name: 'Por eje' })).toBeVisible();
    const porEje = page.getByRole('table', { name: 'Resultado por eje' });
    await expect(porEje.getByRole('columnheader')).toHaveText(['Eje', 'Correctas', 'Total', 'Porcentaje']);
    await expect(porEje.locator('tbody tr')).toHaveCount(8);
    await expect(page.locator('p.formato').filter({ hasText: EJES_REFERENCIA.etiqueta })).toBeVisible();
    await expect(page.getByText('Tu plan de estudio en Mi ruta ya tiene en cuenta este diagnóstico.')).toBeVisible();
    await expect(page.getByRole('link', { name: 'Mi ruta' })).toHaveAttribute('href', /\/entrenar\/$/);
    await expect(page.getByRole('heading', { level: 2, name: 'Análisis de errores' })).toBeVisible();

    const intentos = await intentosGuardados(page);
    expect(intentos).toHaveLength(TOTAL);
    expect(intentos.every((i) => i.modo === 'diagnostico')).toBe(true);
    expect(new Set(intentos.map((i) => i.sesion)).size).toBe(1);

    await page.getByRole('button', { name: 'Hacer otro diagnóstico' }).click();
    await expect(page.getByRole('button', { name: 'Empezar el diagnóstico' })).toBeVisible();
  });

  test('doble toque en Terminar y calificar registra una sola vez', async ({ page }) => {
    await abrir(page, './entrenar/diagnostico/');
    await page.getByRole('button', { name: 'Empezar el diagnóstico' }).click();
    await responderTodas(page, TOTAL);
    await page.getByRole('button', { name: 'Terminar y calificar' }).dblclick();
    await expect(page.getByRole('heading', { level: 2, name: 'Resultado' })).toBeVisible();
    // Sin la guarda, el segundo toque registra los 15 intentos otra vez.
    await expect.poll(async () => (await intentosGuardados(page)).length).toBe(TOTAL);
    await page.waitForTimeout(300);
    expect(await intentosGuardados(page)).toHaveLength(TOTAL);
  });

  test('el simulacro muestra el formato y el ajuste de tiempo', async ({ page }) => {
    await abrir(page, './entrenar/simulacro/');
    await expect(page.locator('p.formato')).toHaveText(FORMATO_PRUEBA.etiqueta);
    const tiempo = page.getByRole('radiogroup', { name: 'Tiempo' });
    await expect(tiempo.getByRole('radio', { name: `${FORMATO_SIMULACRO.minutos} minutos`, exact: true })).toBeChecked();
    await expect(
      tiempo.getByRole('radio', { name: `${Math.ceil(FORMATO_SIMULACRO.minutos * 1.5)} minutos (tiempo adicional)` })
    ).toBeVisible();
    await expect(tiempo.getByRole('radio', { name: 'Sin límite de tiempo' })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Empezar el simulacro' })).toBeEnabled();
  });

  test('el simulacro sobrevive a una recarga', async ({ page }) => {
    await abrir(page, './entrenar/simulacro/');
    await page.getByRole('button', { name: 'Empezar el simulacro' }).click();
    await expect(page.getByRole('timer')).toBeVisible();

    const primera = page.locator('article[data-pregunta] input[type="radio"]').first();
    const valor = await primera.getAttribute('value');
    await primera.check();
    await expect(page.getByRole('button', { name: 'Pregunta 1, respondida' })).toBeVisible();
    await page.getByRole('button', { name: 'Siguiente' }).click();
    await expect(page.getByRole('heading', { level: 2, name: /^Pregunta 2 de/ })).toBeVisible();

    await page.reload();
    await expect(page.locator('.prueba-contenedor')).toHaveAttribute('data-listo', 'true');
    await expect(page.getByRole('heading', { level: 2, name: /^Pregunta 2 de/ })).toBeVisible();
    await expect(page.getByRole('timer')).toBeVisible();
    await page.getByRole('button', { name: 'Anterior' }).click();
    await expect(page.getByRole('heading', { level: 2, name: /^Pregunta 1 de/ })).toBeVisible();
    await expect(page.locator(`article[data-pregunta] input[type="radio"][value="${valor}"]`)).toBeChecked();
  });

  test('terminar con preguntas sin responder pide confirmación', async ({ page }) => {
    await abrir(page, './entrenar/simulacro/');
    await page.getByRole('button', { name: 'Empezar el simulacro' }).click();
    await page.locator('article[data-pregunta] input[type="radio"]').first().check();
    await page.getByRole('button', { name: 'Terminar y calificar' }).click();
    await expect(page.getByText(`Te faltan ${TOTAL - 1} preguntas sin responder.`)).toBeVisible();

    await page.getByRole('button', { name: 'Seguir respondiendo' }).click();
    await expect(page.getByRole('heading', { level: 2, name: /^Pregunta 1 de/ })).toBeVisible();

    await page.getByRole('button', { name: 'Terminar y calificar' }).click();
    await page.getByRole('button', { name: 'Sí, terminar ahora' }).click();
    await expect(page.getByText(/^Puntaje del simulacro: .+ de 100\.$/)).toBeVisible();
    await expect(
      page.getByText('Referencia: la prueba eliminatoria se aprueba con 60/100 (Acuerdo, art. 13).')
    ).toBeVisible();
    await expect(page.getByText(FORMATO_PRUEBA.notaCalificacion)).toBeVisible();
    await expect(page.locator('.analisis-errores').getByText('Sin responder')).toHaveCount(TOTAL - 1);
    await expect(page.getByRole('button', { name: 'Hacer otro simulacro' })).toBeVisible();
  });

  test('el tiempo agotado califica lo respondido', async ({ page }) => {
    await page.clock.install();
    await abrir(page, './entrenar/simulacro/');
    await page.getByRole('button', { name: 'Empezar el simulacro' }).click();
    await page.locator('article[data-pregunta] input[type="radio"]').first().check();
    await expect(page.getByRole('button', { name: 'Pregunta 1, respondida' })).toBeVisible();

    await page.clock.fastForward((FORMATO_SIMULACRO.minutos + 1) * 60_000);
    await expect(page.getByText(/^Puntaje del simulacro:/)).toBeVisible();
    const filas = page.getByRole('table', { name: 'Resultado por componente' }).locator('tbody tr');
    // Una sola pregunta respondida: las demás aparecen sin responder.
    const sinResponder = await filas.locator('td:nth-child(3)').allTextContents();
    expect(sinResponder.map(Number).reduce((a, b) => a + b, 0)).toBe(TOTAL - 1);

    await page.reload();
    await expect(page.locator('.prueba-contenedor')).toHaveAttribute('data-listo', 'true');
    await expect(page.getByRole('button', { name: 'Empezar el simulacro' })).toBeVisible();
    await expect(page.locator('article[data-pregunta]')).toHaveCount(0);
  });

  test('avisa cuando quedan 10 minutos y 1 minuto', async ({ page }) => {
    await page.clock.install();
    await abrir(page, './entrenar/simulacro/');
    await page.getByRole('button', { name: 'Empezar el simulacro' }).click();
    await expect(page.getByRole('timer')).toBeVisible();
    await page.clock.fastForward((FORMATO_SIMULACRO.minutos - 10) * 60_000);
    await expect(page.getByRole('status').filter({ hasText: 'Quedan 10 minutos.' })).toBeVisible();
    await page.clock.fastForward(9 * 60_000);
    await expect(page.getByRole('status').filter({ hasText: 'Queda 1 minuto.' })).toBeVisible();
  });

  test('se puede elegir sin límite de tiempo', async ({ page }) => {
    await abrir(page, './entrenar/simulacro/');
    await page.getByRole('radio', { name: 'Sin límite de tiempo' }).check();
    await page.getByRole('button', { name: 'Empezar el simulacro' }).click();
    await expect(page.getByRole('heading', { level: 2, name: /^Pregunta 1 de/ })).toBeVisible();
    await expect(page.getByRole('timer')).toHaveCount(0);
  });

  test('banco vacío no deja empezar', async ({ page }) => {
    await usarBancoDePrueba(page, (b) => ({ ...b, preguntas: [], casos: {} }));
    await abrir(page, './entrenar/simulacro/');
    await expect(page.getByText('Todavía no hay preguntas para armar la prueba.')).toBeVisible();
    await expect(page.getByRole('button', { name: 'Empezar el simulacro' })).toHaveCount(0);
  });

  test('sin violaciones WCAG en el diagnóstico: inicio, prueba y resultado', async ({ page }) => {
    await abrir(page, './entrenar/diagnostico/');
    await sinViolaciones(page);
    await page.getByRole('button', { name: 'Empezar el diagnóstico' }).click();
    await page.locator('article[data-pregunta] input[type="radio"]').first().check();
    await sinViolaciones(page);
    await page.getByRole('button', { name: 'Terminar y calificar' }).click();
    await page.getByRole('button', { name: 'Sí, terminar ahora' }).click();
    await expect(page.getByRole('heading', { level: 2, name: 'Resultado' })).toBeVisible();
    await expect(page.getByRole('link', { name: 'Mi ruta' })).toBeVisible();
    await sinViolaciones(page);
  });

  test('sin violaciones WCAG durante la prueba y en el resultado', async ({ page }) => {
    await abrir(page, './entrenar/simulacro/');
    await sinViolaciones(page);
    await page.getByRole('button', { name: 'Empezar el simulacro' }).click();
    await page.locator('article[data-pregunta] input[type="radio"]').first().check();
    await sinViolaciones(page);
    await page.getByRole('button', { name: 'Terminar y calificar' }).click();
    await sinViolaciones(page);
    await page.getByRole('button', { name: 'Sí, terminar ahora' }).click();
    await expect(page.getByRole('heading', { level: 2, name: 'Resultado' })).toBeVisible();
    await sinViolaciones(page);
  });
});

test.describe('pruebas sin javascript', () => {
  test.use({ javaScriptEnabled: false });

  test('sin JavaScript avisa', async ({ page }) => {
    await page.goto('./entrenar/diagnostico/');
    expect(await page.content()).toContain('El diagnóstico necesita JavaScript');
    await page.goto('./entrenar/simulacro/');
    expect(await page.content()).toContain('El simulacro necesita JavaScript');
  });
});
