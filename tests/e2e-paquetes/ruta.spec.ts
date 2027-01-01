import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { parse } from 'yaml';
import { HECHOS_CAR } from '../../concursos/car-2026/hechos';
import { hechosDelTexto } from '../../concursos/car-2026/lib/hechos-en-lecciones';

// La Ruta del concurso del CAR en la publicación combinada (dist-publicacion/car/).
const CAR = '/concurso-docente-abierto/car/';
const RUTA = `${CAR}ruta/`;
const DIR_RUTA = join('concursos', 'car-2026', 'contenido', 'lecciones', 'ruta');

const SLUGS = ['etapas', 'inscripcion-simo', 'requisitos-minimos', 'pruebas', 'antecedentes', 'reclamaciones-y-elegibles'];

/** El título de la lección y los hechos de HECHOS_CAR que usa, leídos de su MDX. */
function leccion(slug: string) {
  const texto = readFileSync(join(DIR_RUTA, `${slug}.mdx`), 'utf8');
  const [, encabezado, cuerpo] = texto.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n([\s\S]*)$/)!;
  const { titulo } = parse(encabezado) as { titulo: string };
  const { resueltos } = hechosDelTexto(HECHOS_CAR, cuerpo);
  return { titulo, sinVerificar: resueltos.filter((r) => !r.hecho.verificado).map((r) => r.ruta) };
}

async function sinViolaciones(page: Page) {
  const resultado = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa']).analyze();
  const resumen = resultado.violations.map((v) => ({
    regla: v.id,
    nodos: v.nodes.map((n) => `${n.target.join(' ')} :: ${(n.failureSummary ?? '').split('\n').slice(0, 3).join(' | ')}`),
  }));
  expect(resumen).toEqual([]);
}

test.describe('Ruta del concurso CAR', () => {
  test('/car/ruta/ lista las seis lecciones en orden', async ({ page }) => {
    await page.goto(RUTA);
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Ruta del concurso');
    const enlaces = page.getByRole('main').getByRole('listitem').getByRole('link');
    await expect(enlaces).toHaveCount(SLUGS.length);
    expect(await enlaces.evaluateAll((as) => as.map((a) => a.getAttribute('href')))).toEqual(
      SLUGS.map((s) => `${RUTA}${s}/`),
    );
    expect(await enlaces.allTextContents()).toEqual(SLUGS.map((s) => leccion(s).titulo));
    await sinViolaciones(page);
  });

  test('la navegación y la portada llevan a la ruta', async ({ page }) => {
    await page.goto(CAR);
    await expect(page.getByRole('navigation').getByRole('link', { name: 'Ruta del concurso' })).toHaveAttribute('href', RUTA);
    await expect(page.getByRole('main').locator(`a[href="${RUTA}"]`).first()).toBeVisible();
  });

  for (const slug of SLUGS) {
    test(`la lección ${slug}: "Provisional" solo si usa un hecho sin verificar`, async ({ page }) => {
      const { titulo, sinVerificar } = leccion(slug);
      await page.goto(`${RUTA}${slug}/`);
      await expect(page.getByRole('heading', { level: 1 })).toHaveText(titulo);
      const provisionales = page.getByRole('main').getByText(/Provisional/);
      if (sinVerificar.length > 0) {
        await expect(provisionales.first()).toBeVisible();
      } else {
        await expect(provisionales).toHaveCount(0);
      }
      await expect(page.getByRole('heading', { level: 2, name: 'Qué hacer ahora' })).toBeVisible();
      await expect(page.getByRole('main').locator(`a[href="${CAR}empleos/"]`).first()).toBeVisible();
      await expect(page.getByRole('main')).not.toContainText(/docente/i);
      await sinViolaciones(page);
    });
  }

  test('a 375 px de ancho ninguna lección se sale de la pantalla', async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 812 });
    for (const slug of [...SLUGS.map((s) => `${RUTA}${s}/`), RUTA]) {
      await page.goto(slug);
      const ancho = await page.evaluate(() => document.documentElement.scrollWidth);
      expect(ancho, slug).toBeLessThanOrEqual(375);
    }
  });

  test('la lección de pruebas trae lo propio de la CVC y los ejes temáticos como provisionales', async ({ page }) => {
    await page.goto(`${RUTA}pruebas/`);
    const cvc = page.getByRole('region', { name: /CVC/ });
    await expect(cvc).toBeVisible();
    // Lo que difiere de la regla general: la Tabla No. 10 (conductores mecánicos) y la No. 11 (técnico administrativo).
    await expect(cvc.getByRole('table')).toHaveCount(2);
    await expect(cvc.getByRole('table').nth(1)).toContainText('Prueba de Ejecución terrestre');
    await expect(page.getByText(/^Provisional:/)).toBeVisible();
  });

  test('en pruebas la tabla general se ve y las variantes van plegadas con su fuente (Ruling T8-1)', async ({ page }) => {
    await page.goto(`${RUTA}pruebas/`);
    await expect(page.getByRole('table', { name: /exigen experiencia \(ascenso/ })).toBeVisible();
    const plegables = page.locator('main details');
    await expect(plegables).toHaveCount(3);
    for (const d of await plegables.all()) await expect(d).not.toHaveAttribute('open', '');
    const ejecucion = page.locator('main details', { has: page.getByText('Si tu empleo tiene prueba de ejecución') });
    await expect(ejecucion.getByRole('table')).toBeHidden();
    await ejecucion.getByText('Si tu empleo tiene prueba de ejecución').click();
    await expect(ejecucion.getByRole('table', { name: 'Empleos con prueba de ejecución' })).toBeVisible();
    await expect(ejecucion.getByText(/^Fuente:/)).toBeVisible();
    await sinViolaciones(page);
  });

  test('la lección de antecedentes trae lo propio de la CVC', async ({ page }) => {
    await page.goto(`${RUTA}antecedentes/`);
    await expect(page.getByRole('region', { name: /CVC/ })).toBeVisible();
  });

  test('/car/revision/ cuenta las lecciones y Acerca la enlaza', async ({ page }) => {
    await page.goto(`${CAR}acerca/`);
    await page.getByRole('link', { name: 'cola de revisión' }).click();
    await expect(page).toHaveURL(`${CAR}revision/`);
    const fila = page.getByRole('row', { name: /^Lecciones/ });
    await expect(fila).toBeVisible();
    // Las de la Ruta y las de Aprende: todos los .mdx del paquete.
    const lecciones = readdirSync(join(DIR_RUTA, '..'), { recursive: true }).filter((f) => String(f).endsWith('.mdx'));
    expect(lecciones.length).toBeGreaterThan(SLUGS.length);
    await expect(fila.getByRole('cell').nth(1)).toHaveText(String(lecciones.length));
  });
});
