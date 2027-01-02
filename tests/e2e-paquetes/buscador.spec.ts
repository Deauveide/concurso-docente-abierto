import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';

// El buscador de empleos del CAR en la publicación combinada (dist-publicacion/car/), con los datos reales de SIMO.
const CAR = '/concurso-docente-abierto/car/';
const EMPLEOS = `${CAR}empleos/`;

const combobox = (page: Page) => page.getByRole('combobox', { name: /Tu título o núcleo básico/ });
const resultados = (page: Page) => page.locator('[data-opec]');
const listo = (page: Page) => expect(page.locator('.buscador-empleos')).toHaveAttribute('data-listo', 'true');

async function elegirNbc(page: Page, texto: string, nbc: string) {
  await combobox(page).fill(texto);
  await page.getByRole('option', { name: new RegExp(`^${nbc} ·`) }).click();
  await expect(combobox(page)).toHaveValue(nbc);
}

async function opecs(page: Page) {
  return resultados(page).evaluateAll((els) => els.map((e) => Number(e.getAttribute('data-opec'))));
}

async function sinViolaciones(page: Page) {
  const resultado = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa']).analyze();
  const resumen = resultado.violations.map((v) => ({
    regla: v.id,
    nodos: v.nodes.map((n) => `${n.target.join(' ')} :: ${(n.failureSummary ?? '').split('\n').slice(0, 3).join(' | ')}`),
  }));
  expect(resumen).toEqual([]);
}

/** Espera a que el service worker del CAR controle la página y tenga `ruta` en su precaché. */
async function activarServiceWorker(page: Page, ruta: string) {
  await page.goto(CAR);
  await page.evaluate(async () => {
    await navigator.serviceWorker.ready;
  });
  await page.waitForFunction(() => navigator.serviceWorker.controller !== null, null, { timeout: 30_000 });
  await page.waitForFunction(
    async (ruta) => {
      for (const nombre of await caches.keys()) {
        const claves = await (await caches.open(nombre)).keys();
        if (claves.some((c) => new URL(c.url).pathname === ruta)) return true;
      }
      return false;
    },
    ruta,
    { timeout: 30_000 },
  );
}

test.describe('buscador de empleos CAR', () => {
  test.describe('sin service worker', () => {
    test.use({ serviceWorkers: 'block' });

    test('«Arquitecto» sugiere las dos claves de arquitectura y cada resultado dice por dónde coincide', async ({ page }) => {
      await page.goto(EMPLEOS);
      await listo(page);
      await expect(page.getByText(/Datos de SIMO consultados el \d+ de \w+ de \d{4}/)).toBeVisible();
      await expect(page.getByText('El buscador muestra lo que dice la OPEC; no reemplaza la verificación de requisitos mínimos de la CNSC')).toBeVisible();
      await expect(resultados(page)).toHaveCount(0);

      await combobox(page).fill('Arquitecto');
      await expect(combobox(page)).toHaveAttribute('aria-expanded', 'true');
      await expect(page.getByRole('option', { name: /^ARQUITECTURA Y AFINES ·/ })).toBeVisible();
      await expect(page.getByRole('option', { name: /^ARQUITECTURA ·/ })).toBeVisible();
      await expect(page.getByText(/«ARQUITECTURA Y AFINES» y «ARQUITECTURA»/).first()).toBeVisible();

      await page.getByRole('option', { name: /^ARQUITECTURA Y AFINES ·/ }).click();
      await expect(combobox(page)).toHaveAttribute('aria-expanded', 'false');
      const n = await resultados(page).count();
      expect(n).toBeGreaterThan(0);
      for (let i = 0; i < n; i++) await expect(resultados(page).nth(i)).toContainText(/Coincide por: (requisito principal|alternativa \d+)/);
      await expect(page.getByText('SIMO también usa «ARQUITECTURA», un nombre casi igual: los resultados incluyen los dos.')).toBeVisible();
      await expect(page.locator('tr[data-corporacion="cvc"]')).toContainText('Tuluá');
      await sinViolaciones(page);
    });

    test('«Tu formación» quita los empleos que solo admiten otra carrera', async ({ page }) => {
      await page.goto(`${EMPLEOS}#corporacion=corpocaldas`);
      await listo(page);
      await elegirNbc(page, 'Arquitecto', 'ARQUITECTURA Y AFINES');
      expect(await opecs(page)).toEqual([251174, 251188]);
      // En pantalla ancha los campos quedan legibles, no apretados en una columna.
      expect((await page.getByLabel('Tu carrera').boundingBox())!.width).toBeGreaterThan(200);
      await page.getByLabel('Tu carrera').selectOption('ARQUITECTURA');
      await page.getByLabel('Tipo de carrera').selectOption('profesional');
      await expect(resultados(page)).toHaveCount(1);
      expect(await opecs(page)).toEqual([251174]);
    });

    test('el combobox se maneja con flechas, Enter y Escape', async ({ page }) => {
      await page.goto(EMPLEOS);
      await listo(page);
      const campo = combobox(page);
      await campo.fill('Arquitecto');
      await campo.press('ArrowDown');
      const activa = await campo.getAttribute('aria-activedescendant');
      expect(activa).toBeTruthy();
      await expect(page.locator(`[id="${activa}"]`)).toHaveAttribute('aria-selected', 'true');
      const nombre = (await page.locator(`[id="${activa}"] .nombre-nbc`).textContent())!;
      await campo.press('Enter');
      await expect(campo).toHaveValue(nombre);
      await expect(campo).toHaveAttribute('aria-expanded', 'false');
      await expect(resultados(page).first()).toBeVisible();

      await campo.fill('Arquitecto');
      await expect(campo).toHaveAttribute('aria-expanded', 'true');
      await campo.press('Escape');
      await expect(campo).toHaveAttribute('aria-expanded', 'false');
      await expect(campo).toHaveValue('Arquitecto');
    });

    test('la CVC: el ancla deja el filtro puesto y las dos claves de arquitectura suman 29 vacantes', async ({ page }) => {
      await page.goto(`${EMPLEOS}#corporacion=cvc`);
      await listo(page);
      const corporacion = page.getByLabel('Corporación');
      await expect(corporacion).toHaveValue('cvc');
      await expect(corporacion.locator('option:checked')).toHaveText('CVC — VALLE DEL CAUCA');
      // Sin NBC elegido no hay resultados, aunque el filtro esté puesto.
      await expect(resultados(page)).toHaveCount(0);

      await elegirNbc(page, 'Arquitecto', 'ARQUITECTURA Y AFINES');
      await expect(resultados(page)).toHaveCount(6);
      const encontradas = await opecs(page);
      const vacantes = await resultados(page).evaluateAll((els) => els.reduce((s, e) => s + Number(e.getAttribute('data-vacantes')), 0));

      expect(encontradas.sort()).toEqual([251069, 251071, 251073, 251074, 251091, 251113]);
      expect(vacantes).toBe(29);
      await expect(page.getByRole('status').filter({ hasText: '6 empleos' })).toContainText('29 vacantes');
    });

    test('la portada lleva a la CVC y a todas las corporaciones, que quita el filtro guardado', async ({ page }) => {
      await page.goto(CAR);
      await page.getByRole('link', { name: 'Busca tu título entre los empleos de la CVC' }).click();
      await listo(page);
      await expect(page.getByLabel('Corporación')).toHaveValue('cvc');

      await page.goto(CAR);
      await page.getByRole('link', { name: 'Empleos de todas las corporaciones' }).click();
      await listo(page);
      await expect(page.getByLabel('Corporación')).toHaveValue('');
    });

    test('«Bachiller» en la CVC: salen los 6 empleos que solo piden bachillerato y el 251115 por su alternativa', async ({ page }) => {
      await page.goto(`${EMPLEOS}#corporacion=cvc`);
      await listo(page);
      await elegirNbc(page, 'Bachiller', 'BACHILLERATO');
      await expect(page.getByRole('heading', { name: 'Empleos cuya OPEC pide «BACHILLERATO»' })).toBeVisible();
      await expect(resultados(page)).toHaveCount(7);
      expect((await opecs(page)).sort()).toEqual([251064, 251083, 251115, 253357, 253361, 255250, 255255]);
      const conductor = page.locator('[data-opec="253361"]');
      await expect(conductor).toContainText('Coincide por: requisito principal');
      await expect(conductor.locator('.ruta-nbc')).toHaveText('Aprobación de 4 años de bachillerato.');
      await expect(page.locator('[data-opec="251115"]')).toContainText('Coincide por: alternativa 1');
      await expect(page.locator('[data-opec="251115"] .ruta-nbc')).toHaveText('Título de bachillerato.');
      await sinViolaciones(page);
    });

    test('la OPEC 251159 muestra sus tres rutas y solo una restringe disciplinas', async ({ page }) => {
      await page.goto(`${EMPLEOS}#corporacion=corpocaldas`);
      await listo(page);
      await elegirNbc(page, 'ingeniero de sistemas', 'INGENIERIA DE SISTEMAS, TELEMATICA Y AFINES');
      const empleo = page.locator('[data-opec="251159"]');
      await expect(empleo).toContainText('Coincide por: requisito principal');
      await expect(empleo).toContainText('Coincide por: alternativa 1');
      await expect(empleo.locator('.ruta-nbc')).toHaveCount(3);
      await expect(empleo.getByText('No restringe disciplinas.')).toHaveCount(2);
      await expect(empleo.getByText(/^Disciplinas que admite:/)).toHaveCount(1);
      await expect(empleo).toContainText('Aprobación de 3 años de carrera profesional');
    });

    test('los empleos reservados para personas con discapacidad llevan marca y el conteo los distingue (OPEC 251067)', async ({ page }) => {
      await page.goto(`${EMPLEOS}#corporacion=cvc`);
      await listo(page);
      await elegirNbc(page, 'ingeniero de sistemas', 'INGENIERIA DE SISTEMAS, TELEMATICA Y AFINES');
      await expect(page.locator('[data-opec="251067"]')).toContainText('Vacante reservada para personas con discapacidad');
      await expect(page.locator('[data-opec="255256"]')).toContainText('Vacante reservada para personas con discapacidad');
      await expect(page.locator('[data-opec="251075"]')).not.toContainText('reservada');
      await expect(page.getByRole('status').filter({ hasText: '9 empleos' })).toContainText('(2 reservados para personas con discapacidad)');

      await page.locator('[data-opec="251067"]').getByRole('link', { name: /Ver la ficha/ }).click();
      const ficha = page.getByRole('region', { name: /OPEC 251067/ });
      await expect(ficha).toContainText('Vacante reservada para personas con discapacidad');
      await expect(ficha).toContainText('se puede optar por varios y decidir antes del cierre de esa modalidad (Anexo, 1.2.3)');
      await sinViolaciones(page);
    });

    test('«zzzz» muestra el aviso con SNIES y SIMO, y ningún resultado', async ({ page }) => {
      await page.goto(EMPLEOS);
      await listo(page);
      await combobox(page).fill('zzzz');
      const aviso = page.getByText('No encontramos ese núcleo básico en la OPEC');
      await expect(aviso).toBeVisible();
      await expect(page.getByRole('link', { name: /SNIES/ })).toHaveAttribute('href', 'https://hecaa.mineducacion.gov.co/consultaspublicas/programas');
      await expect(page.locator('.sin-sugerencias').getByRole('link', { name: /SIMO/ })).toHaveAttribute('href', /^https:\/\/simo\.cnsc\.gov\.co\//);
      await expect(resultados(page)).toHaveCount(0);
      await sinViolaciones(page);
    });

    test('la ficha abre con el ancla, enlaza a SIMO con el número y vuelve al resultado', async ({ page }) => {
      await page.goto(`${EMPLEOS}#corporacion=cvc`);
      await listo(page);
      await elegirNbc(page, 'Arquitecto', 'ARQUITECTURA Y AFINES');
      await page.locator('[data-opec="251069"]').getByRole('link', { name: /Ver la ficha/ }).click();
      await expect(page).toHaveURL(/#opec-251069$/);

      const ficha = page.getByRole('region', { name: /OPEC 251069/ });
      await expect(ficha.getByRole('heading', { level: 2 })).toBeFocused();
      await expect(ficha.getByRole('heading', { name: 'Propósito' })).toBeVisible();
      await expect(ficha.locator('.proposito')).not.toBeEmpty();
      await expect(ficha.getByRole('heading', { name: 'Funciones' })).toBeVisible();
      await expect(ficha.getByText(/Datos de SIMO consultados el/)).toBeVisible();
      const simo = ficha.getByRole('link', { name: 'OPEC 251069 — búscalo en SIMO' });
      await expect(simo).toHaveAttribute('href', /^https:\/\/simo\.cnsc\.gov\.co\//);
      await expect(ficha.getByRole('heading', { name: 'Requisito principal' })).toBeVisible();
      await sinViolaciones(page);

      await ficha.getByRole('link', { name: 'Volver a los resultados' }).click();
      await expect(page.locator('[data-opec="251069"]')).toBeVisible();
      await expect(resultados(page)).toHaveCount(6);
    });

    test('una ficha abierta desde la dirección, sin haber buscado', async ({ page }) => {
      await page.goto(`${EMPLEOS}#opec-251159`);
      await listo(page);
      const ficha = page.getByRole('region', { name: /OPEC 251159/ });
      await expect(ficha).toContainText('TÉCNICO OPERATIVO');
      await expect(ficha.getByRole('heading', { name: 'Alternativa 1' })).toBeVisible();
      await expect(ficha).toContainText('Aprobación de Tres(3) Años de PROFESIONAL en NBC: INGENIERIA DE SISTEMAS');
    });

    test('«Preparar este empleo» está junto a la calculadora, y el aviso de nivel sale solo fuera del profesional', async ({ page }) => {
      for (const [opec, conAviso] of [[251091, false], [251090, true]] as const) {
        await page.goto(`${EMPLEOS}#opec-${opec}`);
        await listo(page);
        const ficha = page.getByRole('region', { name: new RegExp(`OPEC ${opec}`) });
        await expect(ficha.getByRole('link', { name: 'Preparar este empleo' })).toHaveAttribute('href', `${CAR}entrenar/#opec-${opec}`);
        await expect(ficha.getByRole('link', { name: 'Calcular mis antecedentes para este empleo' })).toBeVisible();
        await expect(ficha.getByText(/hecha para el nivel profesional/)).toHaveCount(conAviso ? 1 : 0);
      }
      await sinViolaciones(page);
    });

    test('al recargar vuelven el NBC y los filtros, y toda clave de localStorage empieza por car-2026:', async ({ page }) => {
      await page.goto(EMPLEOS);
      await listo(page);
      await page.getByLabel('Nivel').selectOption('Profesional');
      await page.getByLabel('Corporación').selectOption('cvc');
      await elegirNbc(page, 'Arquitecto', 'ARQUITECTURA Y AFINES');
      const antes = await opecs(page);
      expect(antes.length).toBeGreaterThan(0);

      await page.reload();
      await listo(page);
      await expect(combobox(page)).toHaveValue('ARQUITECTURA Y AFINES');
      await expect(page.getByLabel('Nivel')).toHaveValue('Profesional');
      await expect(page.getByLabel('Corporación')).toHaveValue('cvc');
      expect(await opecs(page)).toEqual(antes);

      const claves = await page.evaluate(() => Object.keys(localStorage));
      expect(claves).toContain('car-2026:busqueda:v1');
      for (const clave of claves) expect(clave, `clave de localStorage "${clave}"`).toMatch(/^car-2026:/);
    });

    test('a 375 px de ancho nada se sale de la pantalla', async ({ page }) => {
      await page.setViewportSize({ width: 375, height: 812 });
      await page.goto(`${EMPLEOS}#corporacion=corpocaldas`);
      await listo(page);
      await elegirNbc(page, 'ingeniero de sistemas', 'INGENIERIA DE SISTEMAS, TELEMATICA Y AFINES');
      await expect(resultados(page).first()).toBeVisible();
      const ancho = () => page.evaluate(() => document.documentElement.scrollWidth);
      expect(await ancho()).toBeLessThanOrEqual(375);
      await page.locator('[data-opec="251159"]').getByRole('link', { name: /Ver la ficha/ }).click();
      await expect(page.getByRole('region', { name: /OPEC 251159/ })).toBeVisible();
      expect(await ancho()).toBeLessThanOrEqual(375);
    });
  });

  test.describe('con el almacenamiento bloqueado', () => {
    test.use({ serviceWorkers: 'block' });

    test('el buscador funciona aunque leer localStorage lance; solo no recuerda la búsqueda', async ({ page }) => {
      await page.addInitScript(() => {
        Object.defineProperty(window, 'localStorage', {
          configurable: true,
          get() {
            throw new DOMException('El almacenamiento está bloqueado', 'SecurityError');
          },
        });
      });
      await page.goto(EMPLEOS);
      await listo(page);
      await elegirNbc(page, 'Arquitecto', 'ARQUITECTURA Y AFINES');
      expect(await resultados(page).count()).toBeGreaterThan(0);
    });
  });

  test('tras una visita en línea, sin conexión funcionan la búsqueda y la ficha', async ({ page, context }) => {
    await activarServiceWorker(page, `${EMPLEOS}detalle/cvc.json`);
    await activarServiceWorker(page, `${EMPLEOS}indice.json`);

    await context.setOffline(true);
    await page.goto(`${EMPLEOS}#corporacion=cvc`);
    await listo(page);
    await elegirNbc(page, 'Arquitecto', 'ARQUITECTURA Y AFINES');
    await expect(resultados(page)).toHaveCount(6);
    await page.locator('[data-opec="251069"]').getByRole('link', { name: /Ver la ficha/ }).click();
    const ficha = page.getByRole('region', { name: /OPEC 251069/ });
    await expect(ficha.locator('.proposito')).not.toBeEmpty();
    await expect(ficha.locator('.funciones li').first()).toBeVisible();
    await context.setOffline(false);
  });
});
