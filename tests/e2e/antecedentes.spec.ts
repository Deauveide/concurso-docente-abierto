import { test, expect } from '@playwright/test';

test.describe('calculadora de antecedentes', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('./herramientas/antecedentes/');
    await page.evaluate(() => localStorage.clear());
    await page.reload();
  });

  test('calcula el rango entre los dos escenarios y lo recuerda al recargar', async ({ page }) => {
    await page.getByLabel('Años de docencia universitaria').fill('6');
    await page
      .getByRole('group', { name: 'Títulos adicionales en otras áreas' })
      .getByLabel('Maestría')
      .check();
    await page.getByLabel('Quintil en Saber Pro').selectOption({ label: 'Quintil 4' });

    await expect(page.getByText('entre 31 y 39 de 100')).toBeVisible();
    await expect(page.getByText('entre 9,3 y 11,7 puntos')).toBeVisible();

    await page.reload();
    await expect(page.getByLabel('Años de docencia universitaria')).toHaveValue('6');
    await expect(
      page.getByRole('group', { name: 'Títulos adicionales en otras áreas' }).getByLabel('Maestría'),
    ).toBeChecked();
  });

  test('los controles están deshabilitados en el HTML estático, antes de cargar el perfil', async ({ browser }) => {
    const ctx = await browser.newContext({ javaScriptEnabled: false, baseURL: test.info().project.use.baseURL });
    const page = await ctx.newPage();
    await page.goto('./herramientas/antecedentes/');
    await expect(page.getByLabel('Años de docencia universitaria')).toBeDisabled();
    await expect(page.getByLabel('Quintil en Saber Pro')).toBeDisabled();
    // Chromium con JavaScript desactivado por CDP no pinta <noscript>; se comprueba que el aviso viene en el HTML.
    expect(await page.content()).toMatch(/<noscript>.*La calculadora necesita JavaScript/s);
    await ctx.close();
  });

  test('rechaza texto que no es número y acepta la coma decimal', async ({ page }) => {
    const campo = page.getByLabel('Años de docencia universitaria');
    await campo.fill('abc');
    await expect(page.getByText('Escribe un número mayor o igual a 0')).toBeVisible();
    await expect(campo).toHaveAttribute('aria-invalid', 'true');

    await campo.fill('2,5');
    await expect(campo).not.toHaveAttribute('aria-invalid', 'true');
    await expect(page.getByText('Escribe un número mayor o igual a 0')).toHaveCount(0);
    await expect(campo).toHaveValue('2,5');
  });

  test('dice qué suma más y quita lo que ya se marcó, también al recargar', async ({ page }) => {
    const seccion = page.getByRole('region', { name: 'Qué sube más tu puntaje' });
    const nombres = seccion.getByRole('heading', { level: 3 });
    await expect(nombres).toHaveText([
      'Un título más en educación: entre 3 y 7,5 puntos',
      'Certificado B2 de una segunda lengua: 1,8 puntos',
      'Un curso de formación continua: 0,3 puntos',
      'Un año más de docencia escolar en el área: 1,2 puntos',
    ]);
    await expect(seccion.getByText('Te caben 5 más')).toBeVisible();

    await page.getByLabel('Tengo certificado vigente de segunda lengua').check();
    await page.getByLabel('Cursos de formación continua válidos').fill('4');
    await expect(seccion.getByText('Te cabe 1 más')).toBeVisible();
    await expect(seccion.getByText('Certificado B2')).toHaveCount(0);

    await page.reload();
    await expect(nombres).toHaveCount(3);
    await expect(seccion.getByText('Certificado B2')).toHaveCount(0);
  });

  test('con la inscripción cerrada no lista acciones', async ({ page }) => {
    // La ventana real aún no tiene días: se cambia la que recibe la isla por una ya cerrada.
    await page.route('**/herramientas/antecedentes/', async (ruta) => {
      const respuesta = await ruta.fetch();
      const html = await respuesta.text();
      const cerrado = html
        .replace('&quot;inicio&quot;:[0,null]', '&quot;inicio&quot;:[0,&quot;2026-01-05&quot;]')
        .replace('&quot;cierre&quot;:[0,null]', '&quot;cierre&quot;:[0,&quot;2026-01-30&quot;]');
      expect(cerrado).not.toBe(html);
      await ruta.fulfill({ response: respuesta, body: cerrado });
    });
    await page.reload();
    const seccion = page.getByRole('region', { name: 'Qué sube más tu puntaje' });
    await expect(seccion.getByText('Las inscripciones cerraron: esto ya no suma en este concurso')).toBeVisible();
    await expect(seccion.getByRole('heading', { level: 3 })).toHaveCount(0);
  });
});
