import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';

// La calculadora de antecedentes del CAR en la publicación combinada (dist-publicacion/car/), con los datos reales de SIMO.
const CAR = '/concurso-docente-abierto/car/';
const EMPLEOS = `${CAR}empleos/`;
const CALCULADORA = `${CAR}herramientas/antecedentes/`;

const listo = (page: Page) => expect(page.locator('.calculadora-car')).toHaveAttribute('data-listo', 'true');
const frase = (page: Page) => page.locator('.resultado-frase');

async function sinViolaciones(page: Page) {
  const resultado = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa']).analyze();
  const resumen = resultado.violations.map((v) => ({
    regla: v.id,
    nodos: v.nodes.map((n) => `${n.target.join(' ')} :: ${(n.failureSummary ?? '').split('\n').slice(0, 3).join(' | ')}`),
  }));
  expect(resumen).toEqual([]);
}

/** El perfil del Step 1 del brief: maestría y especialización, 80 horas, 2 y 1 certificados, 360 días de profesional. */
async function llenarPerfil(page: Page) {
  await page.getByLabel('Maestría', { exact: true }).fill('1');
  await page.getByLabel('Especialización', { exact: true }).fill('1');
  await page.getByLabel('Horas de educación informal').fill('80');
  await page.getByLabel('Certificados de formación académica').fill('2');
  await page.getByLabel('Certificados de formación laboral').fill('1');
  await page.getByLabel(/^Días de experiencia profesional adicionales/).fill('360');
}

test.describe('calculadora de antecedentes CAR', () => {
  test.use({ serviceWorkers: 'block' });

  test('desde la ficha, el botón abre la calculadora; al llenar sale un total y al recargar sigue el perfil', async ({ page }) => {
    await page.goto(`${EMPLEOS}#opec-251107`);
    const ficha = page.getByRole('region', { name: /OPEC 251107/ });
    await ficha.getByRole('link', { name: 'Calcular mis antecedentes para este empleo' }).click();
    await expect(page).toHaveURL(new RegExp(`${CALCULADORA}#opec-251107$`));
    await listo(page);

    const empleo = page.getByRole('region', { name: /OPEC 251107/ });
    await expect(empleo).toContainText('PROFESIONAL ESPECIALIZADO');
    await expect(empleo).toContainText('Título de PROFESIONAL en NBC: DERECHO Y AFINES.');
    await expect(empleo).toContainText('Veintidos(22) meses de EXPERIENCIA PROFESIONAL RELACIONADA');
    await expect(empleo).toContainText('22 meses de experiencia profesional relacionada');

    await llenarPerfil(page);
    // 25 + 2,5 + 10 + 5 + 7,5 = 50; la CVC pondera los antecedentes al 20 % (Acuerdo 198, Tabla No. 8).
    await expect(frase(page)).toContainText('50 de 100');
    await expect(frase(page)).toContainText('10 puntos del puntaje final');
    await expect(page.getByText('Provisional', { exact: true })).toHaveCount(0);
    await sinViolaciones(page);

    await page.reload();
    await listo(page);
    await expect(page.getByLabel('Maestría', { exact: true })).toHaveValue('1');
    await expect(page.getByLabel('Horas de educación informal')).toHaveValue('80');
    await expect(frase(page)).toContainText('50 de 100');

    const claves = await page.evaluate(() => Object.keys(localStorage));
    expect(claves).toEqual(expect.arrayContaining(['car-2026:perfil-antecedentes:v1', 'car-2026:empleo-elegido:v1']));
    for (const clave of claves) expect(clave, `clave de localStorage "${clave}"`).toMatch(/^car-2026:/);

    // Sin ancla, vuelve el último empleo elegido.
    await page.goto(CALCULADORA);
    await listo(page);
    await expect(page.getByRole('region', { name: /OPEC 251107/ })).toBeVisible();
  });

  test('sin empleo elegido, enlaza al buscador de empleos', async ({ page }) => {
    await page.goto(CALCULADORA);
    await listo(page);
    const enlace = page.getByRole('link', { name: 'buscador de empleos' }).first();
    await expect(enlace).toHaveAttribute('href', EMPLEOS);
    await expect(page.getByRole('textbox')).toHaveCount(0);
    await sinViolaciones(page);
  });

  test('un empleo que no requiere experiencia (OPEC 251069) dice que no tiene antecedentes', async ({ page }) => {
    await page.goto(`${CALCULADORA}#opec-251069`);
    await listo(page);
    await expect(page.getByText(/no requiere experiencia/).first()).toBeVisible();
    await expect(page.getByRole('textbox')).toHaveCount(0);
    await sinViolaciones(page);
  });

  test('una vacante reservada (OPEC 251066) solo pide educación y pondera al 10 %', async ({ page }) => {
    await page.goto(`${CALCULADORA}#opec-251066`);
    await listo(page);
    await expect(page.getByText(/reservada para personas con discapacidad/).first()).toBeVisible();
    await expect(page.getByLabel(/^Días de experiencia/)).toHaveCount(0);
    await page.getByLabel('Doctorado', { exact: true }).fill('1');
    await expect(frase(page)).toContainText('25 de 100');
    await expect(frase(page)).toContainText('2,5 puntos del puntaje final');
    await sinViolaciones(page);
  });

  test('un técnico administrativo de la CVC (OPEC 251090) avisa de la Tabla No. 11 y pide días relacionados y laborales', async ({ page }) => {
    await page.goto(`${CALCULADORA}#opec-251090`);
    await listo(page);
    await expect(page.getByText(/Tabla No\. 11/).first()).toBeVisible();
    await expect(page.getByLabel('Tecnológica', { exact: true })).toBeVisible();
    await page.getByLabel(/^Días de experiencia relacionada adicionales/).fill('180');
    await expect(frase(page)).toContainText('20 de 100');
  });

  test('un conductor mecánico de la CVC sin experiencia (OPEC 253361) nombra la prueba de ejecución', async ({ page }) => {
    await page.goto(`${CALCULADORA}#opec-253361`);
    await listo(page);
    const motivo = page.locator('.motivo');
    await expect(motivo).toContainText('no requiere experiencia');
    await expect(motivo).toContainText('prueba de ejecución');
    await expect(motivo).not.toContainText('solo de las pruebas escritas');
  });

  test('la ayuda de los días avisa que se guardan para todos los empleos y hay que revisarlos al cambiar', async ({ page }) => {
    await page.goto(`${CALCULADORA}#opec-251107`);
    await listo(page);
    await expect(page.getByText(/se guardan para todos los empleos: si cambias de empleo, revísalos/)).toBeVisible();
  });

  test('las reglas de la página dicen que no suma la educación formal no finalizada (Anexo, 6.2)', async ({ page }) => {
    await page.goto(CALCULADORA);
    await expect(page.locator('.fuente-bloque').first()).toContainText('6.2 (educación; no suma la educación formal no finalizada)');
  });

  test('dos títulos del mismo nivel se suman: dos especializaciones dan 20 en educación formal', async ({ page }) => {
    await page.goto(`${CALCULADORA}#opec-251107`);
    await listo(page);
    await expect(page.getByText(/la calculadora cuenta uno/)).toHaveCount(0);
    const especializaciones = page.getByLabel('Especialización', { exact: true });
    await especializaciones.fill('2');
    await expect(page.getByRole('row', { name: /^Educación formal/ }).getByRole('cell').first()).toHaveText('20');
    await expect(frase(page)).toContainText('20 de 100');
    await especializaciones.fill('12');
    await expect(page.getByText('Escribe un número entero de 0 a 9.')).toBeVisible();
    await expect(especializaciones).toHaveAttribute('aria-invalid', 'true');
    await expect(frase(page)).toContainText('20 de 100');
    await sinViolaciones(page);
  });

  test('a 375 px de ancho nada se sale de la pantalla', async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 812 });
    await page.goto(`${CALCULADORA}#opec-251090`);
    await listo(page);
    await page.getByLabel(/^Días de experiencia relacionada adicionales/).fill('180');
    const ancho = () => page.evaluate(() => document.documentElement.scrollWidth);
    expect(await ancho()).toBeLessThanOrEqual(375);
    await page.goto(`${CALCULADORA}#opec-251107`);
    await listo(page);
    await llenarPerfil(page);
    expect(await ancho()).toBeLessThanOrEqual(375);
  });

  test('la portada y la lección de antecedentes enlazan la calculadora', async ({ page }) => {
    await page.goto(CAR);
    await expect(page.getByRole('link', { name: 'calculadora de antecedentes' }).first()).toHaveAttribute('href', CALCULADORA);
    await page.goto(`${CAR}ruta/antecedentes/`);
    await expect(page.getByRole('link', { name: 'calculadora de antecedentes' }).first()).toHaveAttribute('href', CALCULADORA);
  });
});

test.describe('calculadora con el almacenamiento bloqueado', () => {
  test.use({ serviceWorkers: 'block' });

  test('calcula aunque leer localStorage lance; solo no recuerda el perfil', async ({ page }) => {
    await page.addInitScript(() => {
      Object.defineProperty(window, 'localStorage', {
        configurable: true,
        get() {
          throw new DOMException('El almacenamiento está bloqueado', 'SecurityError');
        },
      });
    });
    await page.goto(`${CALCULADORA}#opec-251107`);
    await listo(page);
    await llenarPerfil(page);
    await expect(frase(page)).toContainText('50 de 100');
  });
});
