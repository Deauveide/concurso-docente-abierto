import { expect, test, type Page } from '@playwright/test';

// La publicación combinada (dist-publicacion/): el docente en la raíz y el CAR en car/, en el mismo origen,
// como en GitHub Pages. Los dos service workers, manifiestos y almacenes no se estorban.
const DOCENTE = '/concurso-docente-abierto/';
const CAR = '/concurso-docente-abierto/car/';

/**
 * Abre `ruta` y espera a que su service worker esté activado (terminó `activate`, con su limpieza),
 * controle la página y tenga la página `ruta` en su precaché.
 */
async function activarServiceWorker(page: Page, ruta: string) {
  await page.goto(ruta);
  await page.evaluate(async () => {
    await navigator.serviceWorker.ready;
  });
  await page.waitForFunction(
    async () => {
      const registro = await navigator.serviceWorker.getRegistration();
      return registro?.active?.state === 'activated' && navigator.serviceWorker.controller !== null;
    },
    null,
    { timeout: 30_000 },
  );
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

test.describe('dos sitios en una publicación', () => {
  test('el CAR abre sin conexión después de que se activa el service worker docente', async ({ page, context }) => {
    await activarServiceWorker(page, CAR);
    await activarServiceWorker(page, DOCENTE);

    await context.setOffline(true);
    await page.goto(CAR);
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Concurso CAR Abierto');
    await context.setOffline(false);
  });

  test('el service worker CAR tiene su propio alcance y el precaché docente no trae car/', async ({ page, baseURL }) => {
    const origen = new URL(baseURL!).origin;

    await activarServiceWorker(page, CAR);
    const alcanceCar = await page.evaluate(async () => (await navigator.serviceWorker.getRegistration())?.scope);
    expect(alcanceCar).toBe(`${origen}${CAR}`);

    await activarServiceWorker(page, DOCENTE);
    const { alcance, rutas } = await page.evaluate(async () => {
      const registro = await navigator.serviceWorker.getRegistration();
      const alcance = registro?.scope ?? '';
      const nombre = (await caches.keys()).find((n) => n.includes('-precache-') && n.endsWith(alcance));
      const claves = nombre ? await (await caches.open(nombre)).keys() : [];
      return { alcance, rutas: claves.map((c) => new URL(c.url).pathname) };
    });
    expect(alcance).toBe(`${origen}${DOCENTE}`);
    expect(rutas.length).toBeGreaterThan(0);
    expect(rutas.filter((r) => r.startsWith(CAR))).toEqual([]);
  });

  test('los dos manifiestos tienen start_url distintos', async ({ request }) => {
    const docente = await (await request.get(`${DOCENTE}manifest.webmanifest`)).json();
    const car = await (await request.get(`${CAR}manifest.webmanifest`)).json();
    expect(docente.start_url).toBe(DOCENTE);
    expect(car.start_url).toBe(CAR);
  });

  test('el CAR no toca el progreso docente y sus claves llevan el prefijo car-2026:', async ({ page }) => {
    // Progreso docente sembrado con valores sintéticos conocidos, en el mismo origen que el CAR.
    const sembradas: Record<string, string> = {
      'cd:perfil-antecedentes:v1': JSON.stringify({ sintetico: true, anios: 3 }),
      'cd:sesion-simulacro:v1': JSON.stringify({ modo: 'simulacro', id: 'sembrada', actual: 2 }),
    };
    await page.goto(DOCENTE);
    await page.evaluate((claves) => {
      for (const [clave, valor] of Object.entries(claves)) localStorage.setItem(clave, valor);
    }, sembradas);
    const leerAlmacenes = () =>
      page.evaluate(async () => ({
        claves: Object.fromEntries(Object.entries(localStorage)),
        bases: (await indexedDB.databases()).map((bd) => `${bd.name}@${bd.version}`).sort(),
      }));
    const antes = await leerAlmacenes();

    await page.goto(CAR);
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Concurso CAR Abierto');
    await page.goto(`${CAR}acerca/`);
    const despues = await leerAlmacenes();

    for (const [clave, valor] of Object.entries(sembradas)) {
      expect(despues.claves[clave], `clave docente "${clave}"`).toBe(valor);
    }
    for (const [clave, valor] of Object.entries(antes.claves)) {
      expect(despues.claves[clave], `clave previa "${clave}"`).toBe(valor);
    }
    const nuevas = Object.keys(despues.claves).filter((c) => !(c in antes.claves));
    for (const clave of nuevas) expect(clave, `clave de localStorage "${clave}"`).toMatch(/^car-2026:/);

    // IndexedDB: el CAR no crea ni actualiza bases ajenas (cd-progreso incluida); las suyas empiezan por car-2026.
    const ajenas = (bases: string[]) => bases.filter((b) => !b.startsWith('car-2026'));
    expect(ajenas(despues.bases)).toEqual(ajenas(antes.bases));
  });
});
