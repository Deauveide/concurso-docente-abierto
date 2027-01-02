import { test, expect, type Page } from '@playwright/test';
import { sembrarRespuestas } from './ayudas';

/** Abre la portada y espera a que el service worker controle la página y termine el precaché. */
async function activarServiceWorker(page: Page, sufijo = '/ruta/etapas/') {
  await page.goto('./');
  await page.evaluate(async () => {
    await navigator.serviceWorker.ready;
  });
  await page.waitForFunction(() => navigator.serviceWorker.controller !== null, null, { timeout: 30_000 });
  await page.waitForFunction(
    async (sufijo) => {
      const nombres = await caches.keys();
      for (const nombre of nombres) {
        const cache = await caches.open(nombre);
        const claves = await cache.keys();
        if (claves.some((c) => c.url.endsWith(sufijo))) return true;
      }
      return false;
    },
    sufijo,
    { timeout: 30_000 },
  );
}

test('una lección abre sin conexión desde la caché del service worker', async ({ page, context }) => {
  await activarServiceWorker(page);

  await context.setOffline(true);
  await page.goto('./ruta/etapas/');
  await expect(page.getByRole('heading', { level: 1, name: 'Las etapas del concurso' })).toBeVisible();
  await context.setOffline(false);
});

test('el cálculo rápido abre sin conexión desde el precaché', async ({ page, context }) => {
  await activarServiceWorker(page, '/entrenar/calculo-rapido/');

  await context.setOffline(true);
  await page.goto('./entrenar/calculo-rapido/');
  await expect(page.getByRole('heading', { level: 1, name: 'Cálculo rápido' })).toBeVisible();
  await page.getByRole('button', { name: 'Empezar ronda de 10' }).click();
  await expect(page.getByRole('heading', { level: 2, name: 'Ejercicio 1 de 10' })).toBeVisible();
  await context.setOffline(false);
});

test('con el service worker activo, una dirección sin barra final no muestra la portada', async ({ page, context }) => {
  // GitHub Pages redirige /entidades a /entidades/ (301); `astro preview` responde 404. Se emula la redirección:
  // solo se aplica si el service worker deja pasar la navegación a la red en vez de servir la portada.
  await context.route('**/concurso-docente-abierto/entidades', (route) =>
    route.fulfill({ status: 301, headers: { location: '/concurso-docente-abierto/entidades/' } }),
  );
  await activarServiceWorker(page);

  await page.goto('./entidades');
  await expect(page.getByRole('heading', { level: 1, name: 'Comparador de entidades' })).toBeVisible();
});

test('con el service worker activo, una página que no existe muestra la página 404', async ({ page }) => {
  await activarServiceWorker(page);

  await page.goto('./esta-pagina-no-existe/');
  await expect(page.getByRole('heading', { level: 1, name: 'Página no encontrada' })).toBeVisible();
  await expect(page.getByRole('link', { name: 'Volver a la portada' })).toHaveAttribute(
    'href',
    '/concurso-docente-abierto/',
  );
});

// El banco de lectura crítica ya tiene preguntas: la práctica debe quedar lista con el banco de la caché.
for (const [ruta, listo] of [
  ['./entrenar/practica/lectura-critica/', '.practica-contenedor[data-listo="true"]'],
  ['./entrenar/', '.mi-ruta[data-listo="true"]'],
] as const) {
  test(`la práctica abre sin conexión con su banco: ${ruta}`, async ({ page, context }) => {
    await activarServiceWorker(page, '/entrenar/banco/lectura-critica.json');

    await context.setOffline(true);
    await page.goto(ruta);
    await expect(page.locator(listo).first()).toBeVisible();
    await expect(page.locator('.error-carga')).toHaveCount(0);
    await expect(page.getByText('No se pudieron cargar')).toHaveCount(0);
    await context.setOffline(false);
  });
}

test('sin conexión, la lección abre y deja practicar sus preguntas', async ({ page, context }) => {
  await activarServiceWorker(page, '/entrenar/banco/competencias-blandas.json');

  await context.setOffline(true);
  await page.goto('./aprende/competencias-blandas/convivencia-escolar/');
  const practica = page.locator('.practica-leccion');
  await expect(practica).toHaveAttribute('data-listo', 'true');
  await practica.getByRole('radio').first().click();
  await practica.getByRole('button', { name: 'Responder' }).click();
  await expect(practica.locator('.retroalimentacion')).toBeVisible();
  await context.setOffline(false);
});

// La sugerencia de velocidad de Mi ruta (src/lib/plan.ts) agrega `modo`.
test('el cuestionario abre sin conexión con el modo en la dirección', async ({ page, context }) => {
  await activarServiceWorker(page, '/entrenar/banco/razonamiento-cuantitativo.json');

  await context.setOffline(true);
  await page.goto('./entrenar/cuestionario/?componente=razonamiento-cuantitativo&modo=prueba');
  await expect(page.locator('.cuestionario-contenedor')).toHaveAttribute('data-listo', 'true');
  await expect(page.getByRole('radio', { name: 'Prueba escrita' })).toBeChecked();
  await context.setOffline(false);
});

test('«Mis errores» abre sin conexión y empieza su ronda', async ({ page, context }) => {
  await activarServiceWorker(page, '/entrenar/banco/pedagogico.json');
  const preguntaId = await page.evaluate(async () => {
    const banco = await (await fetch('/concurso-docente-abierto/entrenar/banco/pedagogico.json')).json();
    return banco.preguntas[0].id as string;
  });
  await sembrarRespuestas(page, [{ preguntaId, correcta: false }]);

  await context.setOffline(true);
  await page.goto('./entrenar/errores/');
  await page.getByRole('button', { name: 'Corregir esta pregunta' }).click();
  await expect(page.locator(`article[data-pregunta="${preguntaId}"]`)).toBeVisible();
  await context.setOffline(false);
});

// "Ejes por repasar" y la acción del día enlazan al cuestionario con el componente y el eje en la dirección:
// el service worker debe servir la página precacheada aunque la dirección traiga esos parámetros.
test('el cuestionario abre sin conexión con el componente y el eje en la dirección', async ({ page, context }) => {
  await activarServiceWorker(page, '/entrenar/banco/pedagogico.json');

  await context.setOffline(true);
  await page.goto('./entrenar/cuestionario/?componente=pedagogico&eje=pedagogia-y-didactica');
  await expect(page.locator('.cuestionario-contenedor')).toHaveAttribute('data-listo', 'true');
  const grupo = page.getByRole('group', { name: 'Pedagogía y normativa', exact: true });
  await expect(grupo.getByRole('checkbox', { name: 'Incluir Pedagogía y normativa' })).toBeChecked();
  await expect(
    grupo.getByRole('listitem').filter({ hasText: 'Pedagogía y didáctica' }).getByRole('checkbox')
  ).toBeChecked();
  await context.setOffline(false);
});
