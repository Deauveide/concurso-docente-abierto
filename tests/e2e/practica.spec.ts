import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { TEXTO_SIN_PERSISTENCIA } from '../../src/lib/progreso';
import { usarBancoDePrueba } from './ayudas';
import { BANCO_PRUEBA } from './datos/banco-prueba';

test.describe('práctica por componente', () => {
  test.use({ serviceWorkers: 'block' });

  test.beforeEach(async ({ page }) => {
    await usarBancoDePrueba(page);
  });

  test('responde bien y ve la justificación de cada opción', async ({ page }) => {
    await page.goto('./entrenar/practica/lectura-critica/');
    await expect(page.locator('.practica-contenedor')).toHaveAttribute('data-listo', 'true');

    const preguntaEl = page.locator('article[data-pregunta]');
    const id = (await preguntaEl.getAttribute('data-pregunta'))!;
    const p = BANCO_PRUEBA.preguntas.find((x) => x.id === id)!;
    const opcionClave = p.opciones.find((o) => o.id === p.clave)!;

    await page.getByRole('radio', { name: new RegExp(opcionClave.texto) }).click();
    await page.getByRole('button', { name: 'Responder' }).click();

    await expect(page.getByText('¡Correcto!')).toBeVisible();
    await expect(page.locator('ul.justificaciones li')).toHaveCount(p.opciones.length);

    const enlaceAporte = page.getByRole('link', { name: /Sugerir corrección o aporte/ });
    await expect(enlaceAporte).toHaveAttribute('href', /\/issues\/new\?/);
  });

  test('responde mal y ve cuál era la correcta', async ({ page }) => {
    await page.goto('./entrenar/practica/lectura-critica/');
    await expect(page.locator('.practica-contenedor')).toHaveAttribute('data-listo', 'true');

    const preguntaEl = page.locator('article[data-pregunta]');
    const id = (await preguntaEl.getAttribute('data-pregunta'))!;
    const p = BANCO_PRUEBA.preguntas.find((x) => x.id === id)!;
    const opcionIncorrecta = p.opciones.find((o) => o.id !== p.clave)!;

    await page.getByRole('radio', { name: new RegExp(opcionIncorrecta.texto) }).click();
    await page.getByRole('button', { name: 'Responder' }).click();

    await expect(page.getByText('Incorrecto. La respuesta correcta es la')).toBeVisible();
  });

  test('doble toque en Responder muestra la justificación y no salta a la siguiente', async ({ page }) => {
    await page.goto('./entrenar/practica/lectura-critica/');
    await expect(page.locator('.practica-contenedor')).toHaveAttribute('data-listo', 'true');
    await expect(page.getByRole('heading', { level: 2 })).toHaveText('Pregunta 1 de 3');

    await page.locator('input[type="radio"]').first().click();
    await page.getByRole('button', { name: 'Responder' }).dblclick();

    await expect(page.locator('.retroalimentacion')).toBeVisible();
    await expect(page.locator('ul.justificaciones li')).toHaveCount(3);
    await expect(page.getByRole('heading', { level: 2 })).toHaveText('Pregunta 1 de 3');
    await expect(page.getByRole('button', { name: 'Siguiente pregunta' })).toBeVisible();
  });

  test('se responde solo con el teclado', async ({ page }) => {
    await page.goto('./entrenar/practica/lectura-critica/');
    await expect(page.locator('.practica-contenedor')).toHaveAttribute('data-listo', 'true');

    await page.locator('input[type="radio"]').first().focus();
    await page.keyboard.press('ArrowDown');
    await page.keyboard.press('Tab');
    await page.keyboard.press('Enter');

    const retro = page.locator('.retroalimentacion');
    await expect(retro).toBeVisible();
    await expect(retro).toBeFocused();
  });

  test('con el teclado el foco pasa a la retroalimentación sin esperar a que se guarde', async ({ page }) => {
    // La escritura en IndexedDB no termina nunca: la transacción se mantiene viva con lecturas en cadena.
    await page.addInitScript(() => {
      const put = IDBObjectStore.prototype.put;
      IDBObjectStore.prototype.put = function (...args: Parameters<IDBObjectStore['put']>) {
        const almacen = this;
        const hasta = Date.now() + 20_000;
        const girar = () => {
          if (Date.now() < hasta) almacen.get('__colgado__').onsuccess = girar;
        };
        girar();
        return put.apply(this, args);
      };
    });
    await page.goto('./entrenar/practica/lectura-critica/');
    await expect(page.locator('.practica-contenedor')).toHaveAttribute('data-listo', 'true');

    await page.locator('input[type="radio"]').first().focus();
    await page.keyboard.press('ArrowDown');
    await page.keyboard.press('Tab');
    await page.keyboard.press('Enter');

    const retro = page.locator('.retroalimentacion');
    await expect(retro).toBeVisible();
    await expect(retro).toBeFocused({ timeout: 2_000 });
  });

  test('una ronda completa muestra el resultado', async ({ page }) => {
    await page.goto('./entrenar/practica/lectura-critica/');
    await expect(page.locator('.practica-contenedor')).toHaveAttribute('data-listo', 'true');

    for (let i = 0; i < 3; i++) {
      await page.locator('input[type="radio"]').first().click();
      await page.getByRole('button', { name: 'Responder' }).click();
      if (i < 2) {
        await page.getByRole('button', { name: 'Siguiente pregunta' }).click();
      } else {
        await page.getByRole('button', { name: 'Ver resultado' }).click();
      }
    }

    await expect(page.getByRole('heading', { level: 2 })).toHaveText('Resultado de la ronda');
    await expect(page.getByText(/Acertaste \d de 3 preguntas/)).toBeVisible();
  });

  test('la práctica muestra un cronómetro que se puede ocultar y guarda la duración', async ({ page }) => {
    await page.goto('./entrenar/practica/lectura-critica/');
    await expect(page.locator('.practica-contenedor')).toHaveAttribute('data-listo', 'true');

    await expect(page.getByRole('timer')).toBeVisible();
    await expect(page.getByRole('timer')).toHaveText(/^\d+:\d{2}$/);
    const boton = page.getByRole('button', { name: 'Ocultar cronómetro' });
    // La etiqueta dice la acción; con aria-pressed el lector de pantalla leería el estado al revés.
    await expect(boton).not.toHaveAttribute('aria-pressed');

    const resultado = await new AxeBuilder({ page })
      .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
      .analyze();
    expect(resultado.violations).toEqual([]);

    await page.waitForTimeout(150);
    await page.getByRole('radio').first().click();
    await page.getByRole('button', { name: 'Responder' }).click();
    await expect(page.getByText(/¡Correcto!|Incorrecto/)).toBeVisible();

    await expect
      .poll(async () => {
        const intentos = await page.evaluate(
          () =>
            new Promise<{ duracionMs?: number }[]>((resolve, reject) => {
              const pedido = indexedDB.open('cd-progreso');
              pedido.onerror = () => reject(pedido.error);
              pedido.onsuccess = () => {
                const lectura = pedido.result.transaction('datos').objectStore('datos').get('intentos:v1');
                lectura.onsuccess = () => resolve(lectura.result ?? []);
                lectura.onerror = () => reject(lectura.error);
              };
            })
        );
        return intentos.at(-1)?.duracionMs ?? 0;
      })
      .toBeGreaterThan(0);

    await page.reload();
    await expect(page.locator('.practica-contenedor')).toHaveAttribute('data-listo', 'true');
    await page.getByRole('button', { name: 'Ocultar cronómetro' }).click();
    await expect(page.getByRole('timer')).toHaveCount(0);
    await expect(page.getByRole('button', { name: 'Mostrar cronómetro' })).not.toHaveAttribute('aria-pressed');

    await page.reload();
    await expect(page.locator('.practica-contenedor')).toHaveAttribute('data-listo', 'true');
    await expect(page.getByRole('timer')).toHaveCount(0);
    await expect(page.getByRole('button', { name: 'Mostrar cronómetro' })).toBeVisible();
  });

  test('el filtro de contexto reduce la ronda', async ({ page }) => {
    await page.goto('./entrenar/practica/lectura-critica/');
    await expect(page.locator('.practica-contenedor')).toHaveAttribute('data-listo', 'true');

    await page.getByLabel('Contexto de los casos').selectOption({ label: 'Rural' });
    await expect(page.getByRole('heading', { level: 2 })).toHaveText('Pregunta 1 de 2');
  });

  test('sin violaciones WCAG con una pregunta respondida', async ({ page }) => {
    await page.goto('./entrenar/practica/lectura-critica/');
    await expect(page.locator('.practica-contenedor')).toHaveAttribute('data-listo', 'true');

    await page.locator('input[type="radio"]').first().click();
    await page.getByRole('button', { name: 'Responder' }).click();

    const resultado = await new AxeBuilder({ page })
      .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
      .analyze();

    expect(resultado.violations).toEqual([]);
  });

  test('sin IndexedDB la práctica funciona y avisa', async ({ page }) => {
    await page.addInitScript(() => {
      Object.defineProperty(window, 'indexedDB', {
        configurable: true,
        get() {
          throw new DOMException('bloqueado', 'SecurityError');
        },
      });
    });

    await page.goto('./entrenar/practica/lectura-critica/');
    await expect(page.locator('.practica-contenedor')).toHaveAttribute('data-listo', 'true');
    await expect(page.getByText(TEXTO_SIN_PERSISTENCIA)).toBeVisible();

    await page.locator('input[type="radio"]').first().click();
    await page.getByRole('button', { name: 'Responder' }).click();
    await expect(page.locator('.retroalimentacion')).toBeVisible();
  });

  test('componente sin preguntas muestra el aviso', async ({ page }) => {
    await usarBancoDePrueba(page, (b) => ({ ...b, preguntas: [], casos: {} }));
    await page.goto('./entrenar/practica/lectura-critica/');

    await expect(
      page.getByText('Todavía no hay preguntas de este componente')
    ).toBeVisible();
  });
});

test.describe('práctica sin javascript', () => {
  test.use({ javaScriptEnabled: false });

  test('sin JavaScript avisa', async ({ page }) => {
    await page.goto('./entrenar/practica/lectura-critica/');
    const content = await page.content();
    expect(content).toContain('La práctica necesita JavaScript');
  });
});
