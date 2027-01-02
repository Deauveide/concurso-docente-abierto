import { test, expect } from '@playwright/test';
import { TEXTO_SIN_PERSISTENCIA } from '../../src/lib/progreso';
import { abrirPractica, elegirOpcion, intentosGuardados, practicar, responder, sinViolaciones, usarBancoDePrueba } from './ayudas';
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

  test('al fallar ofrece la lección del tema y al acertar no', async ({ page }) => {
    const leccion = { id: 'aprende/lectura-critica/inferir', titulo: 'Inferir' };
    await usarBancoDePrueba(page, (b) => ({ ...b, preguntas: b.preguntas.map((p) => ({ ...p, leccion })) }));
    await abrirPractica(page, 'lectura-critica');
    await responder(page, true);
    const enlaceTema = page.getByRole('link', { name: 'Aprende este tema: Inferir' });
    await expect(enlaceTema).toHaveCount(0);

    await page.getByRole('button', { name: 'Siguiente pregunta' }).click();
    await responder(page, false);
    await expect(enlaceTema).toHaveAttribute('href', /\/aprende\/lectura-critica\/inferir\/$/);
    await sinViolaciones(page);
  });

  test('con un banco anterior, sin el campo de la lección, la retroalimentación sale igual', async ({ page }) => {
    await usarBancoDePrueba(page, (b) => ({
      ...b,
      preguntas: b.preguntas.map(({ leccion: _, ...p }) => p as typeof p & { leccion: null }),
    }));
    await abrirPractica(page, 'lectura-critica');
    await responder(page, false);
    await expect(page.locator('ul.justificaciones li')).toHaveCount(3);
    await expect(page.getByRole('link', { name: /Aprende este tema/ })).toHaveCount(0);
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

    await sinViolaciones(page);

    await page.waitForTimeout(150);
    await page.getByRole('radio').first().click();
    await page.getByRole('button', { name: 'Responder' }).click();
    await expect(page.getByText(/¡Correcto!|Incorrecto/)).toBeVisible();

    await expect.poll(async () => (await intentosGuardados(page)).at(-1)?.duracionMs ?? 0).toBeGreaterThan(0);

    // Con la ronda guardada, al recargar se vuelve a la pregunta respondida, que ya no muestra cronómetro.
    await page.getByRole('button', { name: 'Siguiente pregunta' }).click();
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

    await sinViolaciones(page);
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

  test('recargar con la retroalimentación a la vista no pierde ni duplica', async ({ page }) => {
    await abrirPractica(page, 'lectura-critica');
    await expect(page.getByText('Sigues donde ibas.')).toHaveCount(0);
    await responder(page, true);
    await expect.poll(async () => (await intentosGuardados(page)).length).toBe(1);

    await page.reload();
    await expect(page.getByRole('heading', { level: 2 })).toHaveText('Pregunta 1 de 3');
    await expect(page.getByText('¡Correcto!')).toBeVisible();
    await expect(page.getByText('Sigues donde ibas.')).toBeVisible();
    expect(await intentosGuardados(page)).toHaveLength(1);

    await page.getByRole('button', { name: 'Siguiente pregunta' }).click();
    await page.reload();
    await expect(page.getByRole('heading', { level: 2 })).toHaveText('Pregunta 2 de 3');
    await expect(page.getByRole('button', { name: 'Responder' })).toBeVisible();
    expect(await intentosGuardados(page)).toHaveLength(1);
  });

  test('la pregunta abierta al recargar no guarda su duración', async ({ page }) => {
    await abrirPractica(page, 'lectura-critica');
    await page.waitForTimeout(150);
    await responder(page, true);
    await page.getByRole('button', { name: 'Siguiente pregunta' }).click();
    await page.reload();
    await expect(page.getByRole('heading', { level: 2 })).toHaveText('Pregunta 2 de 3');
    await page.waitForTimeout(150);
    await responder(page, true);
    await page.getByRole('button', { name: 'Siguiente pregunta' }).click();
    await page.waitForTimeout(150);
    await responder(page, true);

    await expect.poll(async () => (await intentosGuardados(page)).length).toBe(3);
    const intentos = await intentosGuardados(page);
    expect(intentos.map((i) => (i.duracionMs ?? 0) > 0)).toEqual([true, false, true]);
    expect(intentos[0].sesion).toBeTruthy();
    expect(new Set(intentos.map((i) => i.sesion)).size).toBe(1);
  });

  test('«Empezar otra ronda» descarta la guardada', async ({ page }) => {
    await abrirPractica(page, 'lectura-critica');
    // Fallada, para que la ronda siguiente traiga otra vez las tres: una acertada de un caso no vuelve ese día.
    await responder(page, false);
    await page.getByRole('button', { name: 'Siguiente pregunta' }).click();
    await page.reload();
    await page.getByRole('button', { name: 'Empezar otra ronda' }).click();
    await expect(page.getByRole('heading', { level: 2 })).toHaveText('Pregunta 1 de 3');
    await expect(page.getByRole('heading', { level: 2 })).toBeFocused();
    await expect(page.getByText('Sigues donde ibas.')).toHaveCount(0);

    await page.reload();
    await expect(page.getByRole('heading', { level: 2 })).toHaveText('Pregunta 1 de 3');
    await expect(page.getByText('Sigues donde ibas.')).toHaveCount(0);
  });

  test('al terminar, la ronda deja de estar guardada', async ({ page }) => {
    await practicar(page, 'lectura-critica', true);
    await expect(page.getByRole('heading', { level: 2 })).toHaveText('Resultado de la ronda');
    await expect(page.getByRole('heading', { level: 2 })).toBeFocused();
    await page.reload();
    await expect(page.getByRole('heading', { level: 2 })).toHaveText('Pregunta 1 de 3');
    await expect(page.getByText('Sigues donde ibas.')).toHaveCount(0);
  });

  test('cambiar el tamaño o el contexto descarta la ronda guardada', async ({ page }) => {
    await abrirPractica(page, 'lectura-critica');
    await responder(page, false);
    await page.getByLabel('Contexto de los casos').focus();
    await page.getByLabel('Contexto de los casos').selectOption({ label: 'Rural' });
    await expect(page.getByRole('heading', { level: 2 })).toHaveText('Pregunta 1 de 2');
    await expect(page.getByLabel('Contexto de los casos')).toBeFocused();
    await page.reload();
    await expect(page.getByRole('heading', { level: 2 })).toHaveText('Pregunta 1 de 3');
    await expect(page.getByText('Sigues donde ibas.')).toHaveCount(0);
  });

  test('con localStorage bloqueado se practica igual', async ({ page }) => {
    await page.addInitScript(() => {
      Object.defineProperty(window, 'localStorage', {
        configurable: true,
        get() {
          throw new DOMException('bloqueado', 'SecurityError');
        },
      });
    });
    await abrirPractica(page, 'lectura-critica');
    await responder(page, true);
    await page.getByRole('button', { name: 'Siguiente pregunta' }).click();
    await expect(page.getByRole('heading', { level: 2 })).toHaveText('Pregunta 2 de 3');
    await expect.poll(async () => (await intentosGuardados(page)).length).toBe(1);
  });

  test('el resultado dice qué corregir y arma esa ronda', async ({ page }) => {
    await abrirPractica(page, 'pedagogico');
    for (let n = 1; n <= 3; n++) {
      const suelta = (await page.locator('article[data-pregunta]').getAttribute('data-pregunta')) === 'pedagogico/suelta-1';
      await responder(page, !suelta);
      await page.getByRole('button', { name: n === 3 ? 'Ver resultado' : 'Siguiente pregunta' }).click();
    }
    await expect(page.getByText('Acertaste 2 de 3 preguntas.')).toBeVisible();
    const ejes = page.getByRole('list', { name: 'Aciertos por eje' }).getByRole('listitem');
    await expect(ejes).toHaveText(['Evaluación del aprendizaje: 2 de 2', 'Pedagogía y didáctica: 0 de 1']);

    await expect(page.getByRole('heading', { level: 3, name: 'Para corregir (1)' })).toBeVisible();
    const revision = page.locator('details.revision-pregunta');
    await expect(revision).toHaveCount(1);
    await expect(revision.locator('ul.justificaciones')).toBeHidden();
    await revision.locator('summary').first().click();
    await expect(revision.locator('ul.justificaciones li')).toHaveCount(3);
    await expect(revision.getByText(/^Tu respuesta: /)).toBeVisible();
    await sinViolaciones(page);

    await page.getByRole('button', { name: 'Corregir esta ahora' }).click();
    await expect(page.getByRole('heading', { level: 2 })).toHaveText('Pregunta 1 de 1');
    await expect(page.getByRole('heading', { level: 2 })).toBeFocused();
    await expect(page.locator('article[data-pregunta="pedagogico/suelta-1"]')).toBeVisible();
    await expect(page.getByText(/^Esta ronda trae/)).toHaveCount(0);
  });

  test('sin fallos no ofrece corregir', async ({ page }) => {
    await practicar(page, 'lectura-critica', true);
    await expect(page.getByText('Acertaste 3 de 3 preguntas.')).toBeVisible();
    await expect(page.getByText(/Para corregir/)).toHaveCount(0);
    await expect(page.getByRole('button', { name: /Corregir/ })).toHaveCount(0);
    await expect(page.getByRole('button', { name: 'Otra ronda', exact: true })).toBeVisible();
    await expect(page.getByRole('link', { name: 'Volver a Mi ruta' })).toBeVisible();
  });

  test('una ronda más corta que lo pedido lo dice', async ({ page }) => {
    await abrirPractica(page, 'lectura-critica');
    const tamano = page.getByLabel('Preguntas por ronda');
    await expect(tamano).toHaveValue('10');
    await expect(tamano.locator('option')).toHaveText(['5', '10', '20', 'Todas']);
    await expect(page.getByText('Esta ronda trae 3 preguntas de las 10 que pediste.')).toBeVisible();
    await tamano.selectOption('Todas');
    await expect(page.getByText(/^Esta ronda trae/)).toHaveCount(0);
    await expect(page.getByRole('heading', { level: 2 })).toHaveText('Pregunta 1 de 3');
  });

  test('un doble toque en Responder guarda un solo intento', async ({ page }) => {
    await abrirPractica(page, 'lectura-critica');
    await elegirOpcion(page, true);
    await page.getByRole('button', { name: 'Responder' }).evaluate((b: HTMLButtonElement) => {
      b.click();
      b.click();
    });
    await expect(page.locator('.retroalimentacion')).toBeVisible();
    await page.waitForTimeout(300);
    expect(await intentosGuardados(page)).toHaveLength(1);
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
