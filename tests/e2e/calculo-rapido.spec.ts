import { test, expect, type Page } from '@playwright/test';

const CLAVE = 'cd:calculo-rapido:v1';

async function abrir(page: Page) {
  await page.goto('./entrenar/calculo-rapido/');
  await expect(page.locator('.calculo-contenedor')).toHaveAttribute('data-listo', 'true');
}

/** Responde la primera opción de cada ejercicio y llega al resultado. */
async function jugarRonda(page: Page) {
  await page.getByRole('button', { name: 'Empezar ronda de 10' }).click();
  for (let i = 1; i <= 10; i++) {
    await expect(page.getByRole('heading', { level: 2, name: `Ejercicio ${i} de 10` })).toBeVisible();
    await page.locator('.calculo-opcion').first().click();
    await expect(page.locator('.retroalimentacion')).toBeFocused();
    await page.getByRole('button', { name: i === 10 ? 'Ver resultado' : 'Siguiente' }).click();
  }
}

test.describe('Cálculo rápido', () => {
  test('una ronda completa de 10 muestra aciertos, ritmo y nivel', async ({ page }) => {
    await abrir(page);
    await expect(page.getByText('Nivel 1')).toBeVisible();
    await expect(page.getByText('meta: 30 s por ejercicio')).toBeVisible();
    await jugarRonda(page);

    // El foco no cae al body: va al encabezado del resultado.
    await expect(page.getByRole('heading', { level: 2, name: 'Resultado de la ronda' })).toBeFocused();
    await expect(page.getByText(/Aciertos: \d+ de 10\./)).toBeVisible();
    await expect(page.getByText(/Ritmo: [\d,]+ s por ejercicio, frente a la meta de 30 s\./)).toBeVisible();
    await expect(page.locator('.calculo-nivel')).toContainText(/nivel/);
    await expect(page.locator('.aviso-almacen')).toHaveCount(0);

    const guardado = await page.evaluate((c) => window.localStorage.getItem(c), CLAVE);
    expect(JSON.parse(guardado ?? 'null').rondas).toHaveLength(1);

    await page.getByRole('button', { name: 'Otra ronda' }).click();
    await expect(page.getByRole('button', { name: 'Empezar ronda de 10' })).toBeFocused();
  });

  test('la retroalimentación trae la explicación del ejercicio', async ({ page }) => {
    await abrir(page);
    await page.getByRole('button', { name: 'Empezar ronda de 10' }).click();
    await page.locator('.calculo-opcion').first().click();
    await expect(page.locator('.retroalimentacion')).toContainText(/Correcto|Incorrecto/);
    await expect(page.locator('.retroalimentacion p').nth(1)).not.toBeEmpty();
    await expect(page.locator('.calculo-opcion').first()).toBeDisabled();
  });

  test('con localStorage bloqueado la ronda funciona y avisa', async ({ page }) => {
    await page.addInitScript(() => {
      Storage.prototype.setItem = () => {
        throw new DOMException('bloqueado', 'QuotaExceededError');
      };
    });
    await abrir(page);
    await expect(page.locator('.aviso-almacen')).toBeVisible();
    await expect(page.getByText('Nivel 1')).toBeVisible();
    await jugarRonda(page);
    await expect(page.getByRole('heading', { level: 2, name: 'Resultado de la ronda' })).toBeVisible();
    await expect(page.locator('.aviso-almacen')).toBeVisible();
  });

  test('una clave ilegible empieza en el nivel 1', async ({ page }) => {
    await page.addInitScript((c) => window.localStorage.setItem(c, '{no es json'), CLAVE);
    await abrir(page);
    await expect(page.getByText('Nivel 1')).toBeVisible();
  });

  test('recargar a mitad de ronda empieza una ronda nueva', async ({ page }) => {
    await abrir(page);
    await page.getByRole('button', { name: 'Empezar ronda de 10' }).click();
    await page.locator('.calculo-opcion').first().click();
    await page.getByRole('button', { name: 'Siguiente' }).click();
    await expect(page.getByRole('heading', { level: 2, name: 'Ejercicio 2 de 10' })).toBeVisible();

    await page.reload();
    await expect(page.locator('.calculo-contenedor')).toHaveAttribute('data-listo', 'true');
    await expect(page.getByRole('button', { name: 'Empezar ronda de 10' })).toBeVisible();
    await expect(page.locator('[role="alert"]')).toHaveCount(0);
  });

  test('Borrar mi progreso en Mi ruta vuelve al nivel 1', async ({ page }) => {
    await page.goto('./');
    await page.evaluate(
      (c) => window.localStorage.setItem(c, JSON.stringify({ nivel: 2, rondas: [] })),
      CLAVE
    );
    await abrir(page);
    await expect(page.getByText('Nivel 2')).toBeVisible();
    await expect(page.getByText('meta: 45 s por ejercicio')).toBeVisible();

    await page.goto('./entrenar/');
    await page.getByRole('button', { name: 'Borrar mi progreso' }).click();
    await page.getByRole('button', { name: 'Sí, borrar' }).click();
    await expect(page.getByText('Tu progreso se borró de este navegador.')).toBeVisible();

    await abrir(page);
    await expect(page.getByText('Nivel 1')).toBeVisible();
  });

  test('/entrenar/ enlaza al modo en «Hoy», antes de «Borrar mi progreso»', async ({ page }) => {
    await page.goto('./entrenar/');
    const enlaceModo = page.getByRole('region', { name: 'Hoy' }).getByRole('link', { name: /Cálculo rápido/ });
    await expect(enlaceModo).toBeVisible();
    await expect(page.getByRole('link', { name: /Cálculo rápido/ })).toHaveCount(1);
    const arribaEnlace = (await enlaceModo.boundingBox())!.y;
    const arribaBorrar = (await page.getByRole('button', { name: 'Borrar mi progreso' }).boundingBox())!.y;
    expect(arribaEnlace).toBeLessThan(arribaBorrar);
    await enlaceModo.click();
    await expect(page.getByRole('heading', { level: 1, name: 'Cálculo rápido' })).toBeVisible();
  });
});
