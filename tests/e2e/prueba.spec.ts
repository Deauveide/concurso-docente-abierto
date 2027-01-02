import { test, expect, type Page } from '@playwright/test';
import { EJES_REFERENCIA, FORMATO_PRUEBA } from '@concurso/entrenamiento';
import { elegirOpcion, intentosGuardados, sinViolaciones, usarBancoDePrueba } from './ayudas';

// El banco de prueba da 3 preguntas por componente: 15 en total.
const TOTAL = 15;
// A una prueba de 15 preguntas, de las 40 del simulacro docente, le tocan 30 de sus 80 minutos.
const MINUTOS = 30;

async function abrir(page: Page, ruta: string) {
  await page.goto(ruta);
  await expect(page.locator('.prueba-contenedor')).toHaveAttribute('data-listo', 'true');
}

async function responderTodas(page: Page, total: number) {
  for (let i = 1; i <= total; i++) {
    await expect(page.getByRole('heading', { level: 2, name: `Pregunta ${i} de ${total}` })).toBeVisible();
    await page.locator('article[data-pregunta] input[type="radio"]').first().check();
    if (i < total) await page.getByRole('button', { name: 'Siguiente' }).click();
  }
}

test.describe('diagnóstico y simulacro', () => {
  test.use({ serviceWorkers: 'block' });

  test.beforeEach(async ({ page }) => {
    await usarBancoDePrueba(page);
  });

  test('el diagnóstico completo muestra el resultado por componente', async ({ page }) => {
    await abrir(page, './entrenar/diagnostico/');
    await expect(
      page.getByText(
        'El diagnóstico tiene hasta 6 preguntas por componente, de fácil a difícil, sin tiempo límite. Al final verás tu punto de partida en cada componente.'
      )
    ).toBeVisible();
    await page.getByRole('button', { name: 'Empezar el diagnóstico' }).click();
    await expect(page.getByRole('timer')).toHaveCount(0);

    await responderTodas(page, TOTAL);
    await page.getByRole('button', { name: 'Terminar y calificar' }).click();

    await expect(page.getByRole('heading', { level: 2, name: 'Resultado' })).toBeVisible();
    const tabla = page.getByRole('table', { name: 'Resultado por componente' });
    await expect(tabla.getByRole('columnheader')).toHaveText([
      'Componente',
      'Correctas',
      'Sin responder',
      'Porcentaje',
    ]);
    await expect(tabla.locator('tbody tr')).toHaveCount(5);

    // Debajo, la tabla por eje: el banco de prueba usa 8 ejes (1 + 2 + 2 + 2 + 1).
    await expect(page.getByRole('heading', { level: 3, name: 'Por eje' })).toBeVisible();
    const porEje = page.getByRole('table', { name: 'Resultado por eje' });
    await expect(porEje.getByRole('columnheader')).toHaveText(['Eje', 'Correctas', 'Total', 'Porcentaje']);
    await expect(porEje.locator('tbody tr')).toHaveCount(8);
    await expect(page.locator('p.formato').filter({ hasText: EJES_REFERENCIA.etiqueta })).toBeVisible();
    await expect(page.getByText('Tu plan de estudio en Mi ruta ya tiene en cuenta este diagnóstico.')).toBeVisible();
    await expect(page.getByRole('link', { name: 'Mi ruta' })).toHaveAttribute('href', /\/entrenar\/$/);
    await expect(page.getByRole('heading', { level: 2, name: 'Análisis de errores' })).toBeVisible();

    const intentos = await intentosGuardados(page);
    expect(intentos).toHaveLength(TOTAL);
    expect(intentos.every((i) => i.modo === 'diagnostico')).toBe(true);
    expect(new Set(intentos.map((i) => i.sesion)).size).toBe(1);

    await page.getByRole('button', { name: 'Hacer otro diagnóstico' }).click();
    await expect(page.getByRole('button', { name: 'Empezar el diagnóstico' })).toBeVisible();
  });

  test('doble toque en Terminar y calificar registra una sola vez', async ({ page }) => {
    await abrir(page, './entrenar/diagnostico/');
    await page.getByRole('button', { name: 'Empezar el diagnóstico' }).click();
    await responderTodas(page, TOTAL);
    await page.getByRole('button', { name: 'Terminar y calificar' }).dblclick();
    await expect(page.getByRole('heading', { level: 2, name: 'Resultado' })).toBeVisible();
    // Sin la guarda, el segundo toque registra los 15 intentos otra vez.
    await expect.poll(async () => (await intentosGuardados(page)).length).toBe(TOTAL);
    await page.waitForTimeout(300);
    expect(await intentosGuardados(page)).toHaveLength(TOTAL);
  });

  test('el simulacro muestra el formato y el ajuste de tiempo', async ({ page }) => {
    await abrir(page, './entrenar/simulacro/');
    await expect(page.locator('p.formato')).toHaveText(FORMATO_PRUEBA.etiqueta);
    await expect(page.getByText('15 preguntas · 30 minutos')).toBeVisible();
    await expect(page.getByText('El banco todavía no alcanza para las 40 de un simulacro completo.')).toBeVisible();
    const tiempo = page.getByRole('radiogroup', { name: 'Tiempo' });
    await expect(tiempo.getByRole('radio', { name: `${MINUTOS} minutos`, exact: true })).toBeChecked();
    await expect(
      tiempo.getByRole('radio', { name: '45 minutos (tiempo adicional)' })
    ).toBeVisible();
    await expect(tiempo.getByRole('radio', { name: 'Sin límite de tiempo' })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Empezar el simulacro' })).toBeEnabled();
  });

  test('el simulacro sobrevive a una recarga', async ({ page }) => {
    await abrir(page, './entrenar/simulacro/');
    await page.getByRole('button', { name: 'Empezar el simulacro' }).click();
    await expect(page.getByRole('timer')).toBeVisible();

    const primera = page.locator('article[data-pregunta] input[type="radio"]').first();
    const valor = await primera.getAttribute('value');
    await primera.check();
    await expect(page.getByRole('button', { name: 'Pregunta 1, respondida' })).toBeVisible();
    await page.getByRole('button', { name: 'Siguiente' }).click();
    await expect(page.getByRole('heading', { level: 2, name: /^Pregunta 2 de/ })).toBeVisible();

    await page.reload();
    await expect(page.locator('.prueba-contenedor')).toHaveAttribute('data-listo', 'true');
    await expect(page.getByRole('heading', { level: 2, name: /^Pregunta 2 de/ })).toBeVisible();
    await expect(page.getByRole('timer')).toBeVisible();
    await page.getByRole('button', { name: 'Anterior' }).click();
    await expect(page.getByRole('heading', { level: 2, name: /^Pregunta 1 de/ })).toBeVisible();
    await expect(page.locator(`article[data-pregunta] input[type="radio"][value="${valor}"]`)).toBeChecked();
  });

  test('terminar con preguntas sin responder pide confirmación', async ({ page }) => {
    await abrir(page, './entrenar/simulacro/');
    await page.getByRole('button', { name: 'Empezar el simulacro' }).click();
    await page.locator('article[data-pregunta] input[type="radio"]').first().check();
    await page.getByRole('button', { name: 'Terminar y calificar' }).click();
    await expect(page.getByText(`Te faltan ${TOTAL - 1} preguntas sin responder.`)).toBeVisible();

    await page.getByRole('button', { name: 'Seguir respondiendo' }).click();
    await expect(page.getByRole('heading', { level: 2, name: /^Pregunta 1 de/ })).toBeVisible();

    await page.getByRole('button', { name: 'Terminar y calificar' }).click();
    await page.getByRole('button', { name: 'Sí, terminar ahora' }).click();
    await expect(page.getByText(/^Puntaje del simulacro: .+ de 100\.$/)).toBeVisible();
    await expect(
      page.getByText('Referencia: la prueba eliminatoria se aprueba con 60/100 (Acuerdo, art. 13).')
    ).toBeVisible();
    await expect(page.getByText(FORMATO_PRUEBA.notaCalificacion)).toBeVisible();
    await expect(page.locator('.analisis-errores').getByText('Sin responder')).toHaveCount(TOTAL - 1);
    await expect(page.getByRole('button', { name: 'Hacer otro simulacro' })).toBeVisible();
  });

  test('el resultado pone primero lo que falta corregir y pliega lo acertado', async ({ page }) => {
    await abrir(page, './entrenar/diagnostico/');
    await page.getByRole('button', { name: 'Empezar el diagnóstico' }).click();
    const acertada = (await page.locator('article[data-pregunta]').getAttribute('data-pregunta'))!;
    await elegirOpcion(page, true);
    await page.getByRole('button', { name: 'Siguiente' }).click();
    const fallada = (await page.locator('article[data-pregunta]').getAttribute('data-pregunta'))!;
    await elegirOpcion(page, false);
    await page.getByRole('button', { name: 'Terminar y calificar' }).click();
    await page.getByRole('button', { name: 'Sí, terminar ahora' }).click();

    const analisis = page.locator('.analisis-errores');
    await expect(analisis.locator('li[data-error]')).toHaveCount(TOTAL - 1);
    const error = analisis.locator(`li[data-error="${fallada}"]`);
    await expect(error.locator('ul.justificaciones')).toBeHidden();
    await error.locator('summary').first().click();
    await expect(error.locator('ul.justificaciones')).toBeVisible();

    const acierto = analisis.locator('li[data-acierto]');
    await expect(acierto).toHaveCount(1);
    await expect(acierto).toHaveAttribute('data-acierto', acertada);
    await expect(acierto).toBeHidden();
    await analisis.getByText('Ver también las que acertaste (1)').click();
    await expect(acierto).toBeVisible();
    await sinViolaciones(page);
  });

  test('lo fallado lleva a la lección de su tema, y sin lección a «qué evalúa»', async ({ page }) => {
    const leccion = { id: 'aprende/competencias-blandas/liderar', titulo: 'Liderar' };
    await usarBancoDePrueba(page, (b) =>
      b.componente === 'competencias-blandas' ? { ...b, preguntas: b.preguntas.map((p) => ({ ...p, leccion })) } : b
    );
    await abrir(page, './entrenar/diagnostico/');
    await page.getByRole('button', { name: 'Empezar el diagnóstico' }).click();
    await page.getByRole('button', { name: 'Terminar y calificar' }).click();
    await page.getByRole('button', { name: 'Sí, terminar ahora' }).click();

    const porEje = page.getByRole('table', { name: 'Resultado por eje' });
    await expect(porEje.getByRole('link', { name: /Repasa este eje.*Liderazgo/ })).toHaveAttribute(
      'href',
      /\/aprende\/competencias-blandas\/liderar\/$/
    );
    await expect(porEje.getByRole('link', { name: /Repasa este eje.*Lectura crítica/ })).toHaveAttribute(
      'href',
      /\/aprende\/lectura-critica\/que-evalua\/$/
    );
    const error = page.locator('li[data-error^="competencias-blandas/"]').first();
    await error.locator('summary').first().click();
    await expect(error.getByRole('link', { name: 'Aprende este tema: Liderar' })).toBeVisible();
  });

  test('la procedencia sale una vez si el caso y la pregunta tienen la misma', async ({ page }) => {
    await abrir(page, './entrenar/diagnostico/');
    await page.getByRole('button', { name: 'Empezar el diagnóstico' }).click();
    await page.getByRole('button', { name: 'Terminar y calificar' }).click();
    await page.getByRole('button', { name: 'Sí, terminar ahora' }).click();
    const lineas = (id: string) => page.locator(`li[data-error="${id}"]`).getByText(/^Elaborado con/);
    await expect(lineas('pedagogico/rio-1')).toHaveCount(1);
    // La segunda del caso es un borrador y el caso está verificado: son dos procedencias.
    await expect(lineas('pedagogico/rio-2')).toHaveCount(2);
  });

  test('a 375 px las tablas del resultado caben sin deslizar', async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 812 });
    await abrir(page, './entrenar/diagnostico/');
    await page.getByRole('button', { name: 'Empezar el diagnóstico' }).click();
    await page.getByRole('button', { name: 'Terminar y calificar' }).click();
    await page.getByRole('button', { name: 'Sí, terminar ahora' }).click();
    const tablas = page.locator('.resultado-prueba .tabla-desplazable');
    await expect(tablas).toHaveCount(2);
    const sobra = await tablas.evaluateAll((ts) => ts.map((t) => t.scrollWidth - t.clientWidth));
    for (const s of sobra) expect(s).toBeLessThanOrEqual(1);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(375);
  });

  test('el tiempo agotado califica lo respondido', async ({ page }) => {
    await page.clock.install();
    await abrir(page, './entrenar/simulacro/');
    await page.getByRole('button', { name: 'Empezar el simulacro' }).click();
    await page.locator('article[data-pregunta] input[type="radio"]').first().check();
    await expect(page.getByRole('button', { name: 'Pregunta 1, respondida' })).toBeVisible();

    await page.clock.fastForward((MINUTOS + 1) * 60_000);
    await expect(page.getByText(/^Puntaje del simulacro:/)).toBeVisible();
    const filas = page.getByRole('table', { name: 'Resultado por componente' }).locator('tbody tr');
    // Una sola pregunta respondida: las demás aparecen sin responder.
    const sinResponder = await filas.locator('td:nth-child(3)').allTextContents();
    expect(sinResponder.map(Number).reduce((a, b) => a + b, 0)).toBe(TOTAL - 1);

    await page.reload();
    await expect(page.locator('.prueba-contenedor')).toHaveAttribute('data-listo', 'true');
    await expect(page.getByRole('button', { name: 'Empezar el simulacro' })).toBeVisible();
    await expect(page.locator('article[data-pregunta]')).toHaveCount(0);
  });

  test('avisa cuando quedan 10 minutos y 1 minuto', async ({ page }) => {
    await page.clock.install();
    await abrir(page, './entrenar/simulacro/');
    await page.getByRole('button', { name: 'Empezar el simulacro' }).click();
    await expect(page.getByRole('timer')).toBeVisible();
    await page.clock.fastForward((MINUTOS - 10) * 60_000);
    await expect(page.getByRole('status').filter({ hasText: 'Quedan 10 minutos.' })).toBeVisible();
    await page.clock.fastForward(9 * 60_000);
    await expect(page.getByRole('status').filter({ hasText: 'Queda 1 minuto.' })).toBeVisible();
  });

  test('se puede elegir sin límite de tiempo', async ({ page }) => {
    await abrir(page, './entrenar/simulacro/');
    await page.getByRole('radio', { name: 'Sin límite de tiempo' }).check();
    await page.getByRole('button', { name: 'Empezar el simulacro' }).click();
    await expect(page.getByRole('heading', { level: 2, name: /^Pregunta 1 de/ })).toBeVisible();
    await expect(page.getByRole('timer')).toHaveCount(0);
  });

  test('otro simulacro prefiere las preguntas que no salieron', async ({ page }) => {
    // Ocho sueltas más por componente: cada simulacro toma 8 de 11.
    await usarBancoDePrueba(page, (b) => {
      const suelta = b.preguntas.find((p) => !p.caso)!;
      const extra = [2, 3, 4, 5, 6, 7, 8, 9].map((n) => ({ ...suelta, id: `${b.componente}/suelta-${n}` }));
      return { ...b, preguntas: [...b.preguntas, ...extra] };
    });
    await abrir(page, './entrenar/simulacro/');
    await expect(page.getByText('40 preguntas · 80 minutos')).toBeVisible();
    await expect(page.getByText(/El banco todavía no alcanza/)).toHaveCount(0);

    const simulacro = async () => {
      await page.getByRole('button', { name: 'Empezar el simulacro' }).click();
      await responderTodas(page, 40);
      await page.getByRole('button', { name: 'Terminar y calificar' }).click();
      await expect(page.getByRole('heading', { level: 2, name: 'Resultado' })).toBeVisible();
    };
    await simulacro();
    await expect.poll(async () => (await intentosGuardados(page)).length).toBe(40);
    await page.getByRole('button', { name: 'Hacer otro simulacro' }).click();
    await simulacro();
    await expect.poll(async () => (await intentosGuardados(page)).length).toBe(80);
    // Entre los dos salen las 11 de cada componente.
    expect(new Set((await intentosGuardados(page)).map((i) => i.preguntaId)).size).toBe(55);
  });

  test('banco vacío no deja empezar', async ({ page }) => {
    await usarBancoDePrueba(page, (b) => ({ ...b, preguntas: [], casos: {} }));
    await abrir(page, './entrenar/simulacro/');
    await expect(page.getByText('Todavía no hay preguntas para armar la prueba.')).toBeVisible();
    await expect(page.getByRole('button', { name: 'Empezar el simulacro' })).toHaveCount(0);
  });

  test('sin violaciones WCAG en el diagnóstico: inicio, prueba y resultado', async ({ page }) => {
    await abrir(page, './entrenar/diagnostico/');
    await sinViolaciones(page);
    await page.getByRole('button', { name: 'Empezar el diagnóstico' }).click();
    await page.locator('article[data-pregunta] input[type="radio"]').first().check();
    await sinViolaciones(page);
    await page.getByRole('button', { name: 'Terminar y calificar' }).click();
    await page.getByRole('button', { name: 'Sí, terminar ahora' }).click();
    await expect(page.getByRole('heading', { level: 2, name: 'Resultado' })).toBeVisible();
    await expect(page.getByRole('link', { name: 'Mi ruta' })).toBeVisible();
    await sinViolaciones(page);
  });

  test('sin violaciones WCAG durante la prueba y en el resultado', async ({ page }) => {
    await abrir(page, './entrenar/simulacro/');
    await sinViolaciones(page);
    await page.getByRole('button', { name: 'Empezar el simulacro' }).click();
    await page.locator('article[data-pregunta] input[type="radio"]').first().check();
    await sinViolaciones(page);
    await page.getByRole('button', { name: 'Terminar y calificar' }).click();
    await sinViolaciones(page);
    await page.getByRole('button', { name: 'Sí, terminar ahora' }).click();
    await expect(page.getByRole('heading', { level: 2, name: 'Resultado' })).toBeVisible();
    await sinViolaciones(page);
  });
});

test.describe('pruebas sin javascript', () => {
  test.use({ javaScriptEnabled: false });

  test('sin JavaScript avisa', async ({ page }) => {
    await page.goto('./entrenar/diagnostico/');
    expect(await page.content()).toContain('El diagnóstico necesita JavaScript');
    await page.goto('./entrenar/simulacro/');
    expect(await page.content()).toContain('El simulacro necesita JavaScript');
  });
});
