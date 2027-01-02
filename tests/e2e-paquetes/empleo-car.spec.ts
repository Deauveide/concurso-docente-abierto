import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { parse } from 'yaml';

// «Tu empleo» en Mi ruta del CAR, en la publicación combinada y con los datos reales de SIMO.
const DOCENTE = '/concurso-docente-abierto/';
const CAR = `${DOCENTE}car/`;
const MI_RUTA = `${CAR}entrenar/`;
const CALCULADORA = `${CAR}herramientas/antecedentes/`;
const CLAVE = 'car-2026:empleo-elegido:v1';

const seccion = (page: Page) => page.getByRole('region', { name: 'Tu empleo' });
const tema = (page: Page, nombre: string) =>
  seccion(page).getByRole('listitem').filter({ has: page.getByText(nombre, { exact: true }) });
const miRutaLista = (page: Page) => expect(page.locator('.mi-ruta')).toHaveAttribute('data-listo', 'true');

async function abrirConEmpleo(page: Page, opec: number | string) {
  await page.addInitScript(([clave, valor]) => localStorage.setItem(clave, valor), [CLAVE, String(opec)]);
  await page.goto(MI_RUTA);
  await miRutaLista(page);
}

async function sinViolaciones(page: Page) {
  const resultado = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa']).analyze();
  expect(resultado.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(' ')).join(', ')}`)).toEqual([]);
}

/** Guarda como falladas todas las preguntas de un componente que llevan ese eje. */
async function fallarEje(page: Page, componente: string, eje: string) {
  const dir = join('concursos', 'car-2026', 'contenido', 'preguntas', componente);
  const intentos = readdirSync(dir)
    .filter((f) => (parse(readFileSync(join(dir, f), 'utf8')) as { ejes: string[] }).ejes.includes(eje))
    .map((f) => ({
      preguntaId: `${componente}/${f.replace(/\.yaml$/, '')}`,
      componente,
      opcion: 'a',
      correcta: false,
      fecha: '2026-11-20',
      instante: 1_795_000_000_000,
      modo: 'practica',
    }));
  await page.evaluate(
    (lista) =>
      new Promise<void>((resolve, reject) => {
        const pedido = indexedDB.open('car-2026-progreso');
        pedido.onerror = () => reject(pedido.error);
        pedido.onsuccess = () => {
          const tx = pedido.result.transaction('datos', 'readwrite');
          tx.objectStore('datos').put(lista, 'intentos:v1');
          tx.oncomplete = () => resolve();
          tx.onerror = () => reject(tx.error);
        };
      }),
    intentos
  );
  return intentos.length;
}

test.describe('tu empleo', () => {
  test.use({ serviceWorkers: 'block' });

  test('desde la ficha, dos toques llevan al cuestionario con los temas del empleo marcados', async ({ page }) => {
    await page.goto(`${CAR}empleos/#opec-251091`);
    await page.getByRole('link', { name: 'Preparar este empleo' }).click();
    await miRutaLista(page);
    await expect(seccion(page).getByRole('heading', { level: 2, name: 'Tu empleo' })).toBeFocused();
    await expect(page).toHaveURL(new RegExp(`${MI_RUTA}$`));
    await expect(seccion(page)).toContainText('PROFESIONAL ESPECIALIZADO');
    await expect(seccion(page)).toContainText('OPEC 251091');
    await expect(seccion(page)).toContainText('No son los ejes oficiales de la prueba: la CNSC todavía no los publica.');

    await seccion(page).getByRole('link', { name: 'Practicar los temas de este empleo' }).click();
    await expect(page.locator('.cuestionario-contenedor')).toHaveAttribute('data-listo', 'true');
    const marcadas = page.getByRole('group', { name: 'Componentes y ejes' }).getByRole('checkbox', { checked: true });
    // Los dos componentes y los siete ejes: ordenamiento, riesgo, conceptos, permisos, sancionatorio, contratación y educación ambiental.
    await expect(marcadas).toHaveCount(9);
    await expect(page.getByRole('button', { name: 'Empezar' })).toBeEnabled();
  });

  test('cada tema dice de qué función sale y lleva a su práctica', async ({ page }) => {
    await abrirConEmpleo(page, 251091);
    await expect(
      tema(page, 'Educación ambiental y participación').getByRole('link', { name: 'Practicar Educación ambiental y participación' })
    ).toHaveAttribute('href', `${CAR}entrenar/cuestionario/?ejes=base-comun/educacion-ambiental`);

    const riesgo = tema(page, 'Gestión del riesgo');
    await expect(riesgo).toContainText('sin empezar');
    await expect(riesgo.getByRole('link', { name: 'Practicar Gestión del riesgo' })).toHaveAttribute(
      'href',
      `${CAR}entrenar/cuestionario/?ejes=territorio-ambiente/gestion-del-riesgo`
    );
    await riesgo.getByText('Lo mencionan 2 funciones y el propósito').click();
    await expect(riesgo.getByText(/EMITIR CONCEPTOS EN RELACION CON LA IDENTIFICACION/)).toBeVisible();
    await expect(seccion(page)).toContainText('6 de sus 11 funciones no coinciden con ningún tema de este sitio');
    await sinViolaciones(page);
  });

  test('el avance de un tema es el de su eje', async ({ page }) => {
    await abrirConEmpleo(page, 251091);
    await expect(tema(page, 'Sancionatorio ambiental')).toContainText('sin empezar');
    const n = await fallarEje(page, 'base-comun', 'sancionatorio-ambiental');
    await page.reload();
    await miRutaLista(page);
    await expect(tema(page, 'Sancionatorio ambiental')).toContainText(`0 de ${n} acertadas`);
  });

  test('el empleo es el mismo en la calculadora y en Mi ruta, y se puede quitar', async ({ page }) => {
    await page.goto(`${CALCULADORA}#opec-251107`);
    await expect(page.getByRole('region', { name: /OPEC 251107/ })).toBeVisible();
    await page.goto(MI_RUTA);
    await miRutaLista(page);
    await expect(seccion(page)).toContainText('OPEC 251107');

    await page.goto(`${CAR}empleos/#opec-251091`);
    await page.getByRole('link', { name: 'Preparar este empleo' }).click();
    await expect(seccion(page)).toContainText('OPEC 251091');
    await page.goto(CALCULADORA);
    await expect(page.getByRole('region', { name: /OPEC 251091/ })).toBeVisible();

    await page.goto(MI_RUTA);
    await seccion(page).getByRole('button', { name: 'Quitar' }).click();
    const invitacion = seccion(page).getByRole('link', { name: 'Busca un empleo' });
    await expect(invitacion).toBeVisible();
    await expect(seccion(page).getByRole('heading', { level: 2 })).toBeFocused();
    await page.reload();
    await miRutaLista(page);
    await expect(invitacion).toHaveAttribute('href', `${CAR}empleos/`);
  });

  test('una copia del progreso trae el empleo y la sección lo muestra sin recargar', async ({ page }) => {
    await page.goto(MI_RUTA);
    await miRutaLista(page);
    await expect(seccion(page).getByRole('link', { name: 'Busca un empleo' })).toBeVisible();
    const copia = {
      tipo: 'respaldo-progreso', version: 1, concurso: 'car-2026', creado: '2027-01-01T00:00:00Z',
      intentos: [], tarjetas: {}, diagnosticos: [], local: { 'empleo-elegido:v1': '251107' },
    };
    await page.getByLabel('Cargar una copia').setInputFiles({
      name: 'copia.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(copia)),
    });
    await expect(seccion(page)).toContainText('OPEC 251107');
  });

  test('un empleo que ya no está en los datos lo dice, con la fecha y el enlace a SIMO', async ({ page }) => {
    await abrirConEmpleo(page, 999999999);
    await expect(seccion(page)).toContainText('La OPEC 999999999 no está en los datos de este sitio');
    await expect(seccion(page)).toContainText(/consultados el \d+ de [a-z]+ de 20\d\d/);
    await expect(seccion(page).getByRole('link', { name: 'SIMO' })).toHaveAttribute('href', /^https:\/\/simo\.cnsc\.gov\.co\//);
    await expect(seccion(page).getByRole('button', { name: 'Quitar' })).toBeVisible();
  });

  test('un empleo sin temas lo dice y ofrece la base común', async ({ page }) => {
    await abrirConEmpleo(page, 250831);
    await expect(seccion(page)).toContainText('Sus funciones no coinciden con ningún tema de este sitio');
    await expect(seccion(page).getByRole('link', { name: 'Practicar los temas de este empleo' })).toHaveCount(0);
    await expect(seccion(page).getByRole('link', { name: 'la base común' })).toHaveAttribute('href', `${CAR}entrenar/practica/base-comun/`);
    await sinViolaciones(page);
  });

  test('un empleo técnico avisa que la práctica es del nivel profesional', async ({ page }) => {
    await abrirConEmpleo(page, 251090);
    await expect(seccion(page)).toContainText('La práctica de este sitio está hecha para el nivel profesional.');
  });

  test('si el detalle no carga, solo falla la sección; Mi ruta no pide el índice del buscador', async ({ page }) => {
    const pedidos: string[] = [];
    page.on('request', (r) => pedidos.push(new URL(r.url()).pathname));
    await page.route('**/empleos/detalle/cvc.json', (r) => r.fulfill({ status: 500, body: '' }));
    await abrirConEmpleo(page, 251091);
    await expect(seccion(page).getByRole('alert')).toContainText('No se pudieron cargar los datos de tu empleo');
    await expect(page.getByRole('region', { name: 'Hoy' }).getByRole('link').first()).toBeVisible();
    expect(pedidos.filter((p) => p.endsWith('/empleos/indice.json'))).toEqual([]);
  });

  test('con localStorage bloqueado, el empleo del ancla se prepara igual', async ({ page }) => {
    await page.addInitScript(() => {
      Object.defineProperty(window, 'localStorage', {
        get: () => {
          throw new DOMException('bloqueado', 'SecurityError');
        },
      });
    });
    await page.goto(`${MI_RUTA}#opec-251091`);
    await expect(seccion(page)).toContainText('OPEC 251091');
    await expect(page).toHaveURL(/#opec-251091$/);
  });

  test('sin almacenamiento, «Saltar al contenido» no quita el empleo', async ({ page }) => {
    await page.addInitScript(() => {
      Object.defineProperty(window, 'localStorage', {
        get: () => {
          throw new DOMException('bloqueado', 'SecurityError');
        },
      });
    });
    await page.goto(`${MI_RUTA}#opec-251091`);
    await expect(seccion(page)).toContainText('PROFESIONAL ESPECIALIZADO');
    await page.evaluate(() => {
      location.hash = '#contenido';
    });
    await page.waitForFunction(() => location.hash === '#contenido');
    // Una vuelta de eventos, para que el cambio de ancla ya se haya atendido.
    await page.evaluate(() => new Promise((listo) => setTimeout(listo, 100)));
    await expect(seccion(page)).toContainText('OPEC 251091');
  });

  test('un ancla con un empleo que no existe no borra el elegido', async ({ page }) => {
    await abrirConEmpleo(page, 251091);
    await page.evaluate(() => {
      location.hash = '#opec-999999999';
    });
    await expect(seccion(page)).toContainText('La OPEC 999999999 no está en los datos de este sitio');
    expect(await page.evaluate((clave) => localStorage.getItem(clave), CLAVE)).toBe('251091');
    await seccion(page).getByRole('button', { name: 'Quitar' }).click();
    await expect(seccion(page)).toContainText('OPEC 251091');
    await expect(page).toHaveURL(new RegExp(`${MI_RUTA}$`));
  });

  test('si el empleo cambia en otra pestaña, esta muestra el nuevo', async ({ page, context }) => {
    await page.goto(`${MI_RUTA}#opec-251091`);
    await expect(seccion(page)).toContainText('PROFESIONAL ESPECIALIZADO');
    const otra = await context.newPage();
    await otra.goto(`${MI_RUTA}#opec-251107`);
    await expect(seccion(otra)).toContainText('OPEC 251107');
    await expect(seccion(page)).toContainText('OPEC 251107');
    await seccion(otra).getByRole('button', { name: 'Quitar' }).click();
    await expect(seccion(page).getByRole('link', { name: 'Busca un empleo' })).toBeVisible();
  });

  test('si las preguntas no cargan, los temas no dicen «sin empezar»', async ({ page }) => {
    await page.route('**/entrenar/banco/*.json', (r) => r.fulfill({ status: 500, body: '' }));
    await abrirConEmpleo(page, 251091);
    await expect(tema(page, 'Gestión del riesgo')).toBeVisible();
    await expect(seccion(page)).not.toContainText('sin empezar');
  });

  test('con una prueba a medias, practicar los temas pregunta qué hacer y no la pierde', async ({ page }) => {
    await page.goto(`${CAR}entrenar/cuestionario/?modo=prueba&componente=comportamentales`);
    await expect(page.locator('.cuestionario-contenedor')).toHaveAttribute('data-listo', 'true');
    await page.getByRole('button', { name: 'Empezar' }).click();
    await expect(page.getByRole('timer')).toBeVisible();

    await abrirConEmpleo(page, 251091);
    await seccion(page).getByRole('link', { name: 'Practicar los temas de este empleo' }).click();
    await expect(page.getByRole('heading', { level: 2, name: 'Tienes una prueba a medias' })).toBeVisible();
    await sinViolaciones(page);
    await page.getByRole('button', { name: 'Practicar estos temas' }).click();
    await expect(page.getByRole('group', { name: 'Componentes y ejes' }).getByRole('checkbox', { checked: true })).toHaveCount(9);

    await page.reload();
    await page.getByRole('button', { name: 'Seguir la prueba' }).click();
    await expect(page.getByRole('timer')).toBeVisible();
    // Ya elegida, recargar la retoma sin volver a preguntar.
    await page.reload();
    await expect(page.getByRole('timer')).toBeVisible();
  });

  test('a 375 px nada se sale de la pantalla', async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 800 });
    await abrirConEmpleo(page, 251091);
    await expect(tema(page, 'Gestión del riesgo')).toBeVisible();
    for (const plegable of await seccion(page).locator('summary').all()) await plegable.click();
    expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(0);
  });

  test('el docente no tiene «Tu empleo»', async ({ page }) => {
    await page.goto(`${DOCENTE}entrenar/`);
    await miRutaLista(page);
    await expect(page.getByRole('heading', { name: 'Tu empleo' })).toHaveCount(0);
  });
});

test.describe('tu empleo sin conexión', () => {
  test.skip(({ browserName }) => browserName !== 'chromium', 'el service worker se prueba en chromium');

  test('tras una visita, la sección y la práctica de sus temas abren sin conexión', async ({ page, context }) => {
    await page.goto(CAR);
    await page.evaluate(async () => {
      await navigator.serviceWorker.ready;
    });
    await page.waitForFunction(() => navigator.serviceWorker.controller !== null, null, { timeout: 30_000 });
    await context.setOffline(true);
    await page.goto(`${MI_RUTA}#opec-251091`);
    await expect(tema(page, 'Gestión del riesgo')).toBeVisible();
    await seccion(page).getByRole('link', { name: 'Practicar los temas de este empleo' }).click();
    await expect(page.locator('.cuestionario-contenedor')).toHaveAttribute('data-listo', 'true');
    await expect(page.getByRole('button', { name: 'Empezar' })).toBeEnabled();
  });
});
