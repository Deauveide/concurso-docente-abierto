import { test, expect, type Page } from '@playwright/test';
import type { BancoComponente } from '../../src/lib/banco';
import { practicar, sembrarRespuestas, sinViolaciones, usarBancoDePrueba } from './ayudas';
import { bancoPara } from './datos/banco-prueba';

const EJE_A_REPASAR = { id: 'pedagogia-y-didactica', nombre: 'Pedagogía y didáctica' };

/** El banco de pedagogía con 5 preguntas sueltas del mismo eje, para poder medir un eje (mínimo 5). */
function ampliar(b: BancoComponente): BancoComponente {
  if (b.componente !== 'pedagogico') return b;
  const suelta = b.preguntas.find((p) => !p.caso)!;
  const extra = [2, 3, 4, 5].map((n) => ({ ...suelta, id: `pedagogico/suelta-${n}` }));
  return { ...b, preguntas: [...b.preguntas, ...extra] };
}

async function abrir(page: Page) {
  await page.goto('./entrenar/');
  await expect(page.locator('.mi-ruta')).toHaveAttribute('data-listo', 'true');
}

/** Siembra en IndexedDB 6 intentos de `componente` de `ms` milisegundos y el diagnóstico hecho, y recarga. */
async function sembrarRitmo(page: Page, componente: string, ms: number) {
  await abrir(page);
  await page.evaluate(
    ([c, duracion]) =>
      new Promise<void>((resolve, reject) => {
        const pedido = indexedDB.open('cd-progreso');
        pedido.onerror = () => reject(pedido.error);
        pedido.onsuccess = () => {
          const tx = pedido.result.transaction('datos', 'readwrite');
          const almacen = tx.objectStore('datos');
          const intentos = [1, 2, 3, 4, 5, 6].map((n) => ({
            preguntaId: `${c}/sembrada-${n}`,
            componente: c,
            opcion: 'a',
            correcta: true,
            fecha: '2026-11-20',
            instante: 1_000 + n,
            modo: 'practica',
            duracionMs: duracion,
          }));
          almacen.put(intentos, 'intentos:v1');
          almacen.put(
            [{ sesion: 'd1', fecha: '2026-11-20', instante: 900, porComponente: [{ componente: c, correctas: 3, total: 6 }] }],
            'diagnosticos:v1'
          );
          tx.oncomplete = () => resolve();
          tx.onerror = () => reject(tx.error);
        };
      }),
    [componente, ms] as const
  );
  await page.reload();
  await expect(page.locator('.mi-ruta')).toHaveAttribute('data-listo', 'true');
}

test.describe('Mi ruta', () => {
  test.use({ serviceWorkers: 'block' });

  test.beforeEach(async ({ page }) => {
    await usarBancoDePrueba(page, ampliar);
  });

  test('sin progreso sugiere el diagnóstico', async ({ page }) => {
    await abrir(page);
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Mi ruta · Lengua Castellana');
    await expect(page.getByRole('link', { name: /Haz el diagnóstico/ })).toBeVisible();
    await expect(page.getByRole('heading', { level: 2, name: 'Prueba eliminatoria (55 %)' })).toBeVisible();
    await expect(page.getByText('Sin datos todavía (0 de 5 preguntas)')).toHaveCount(5);
    await expect(
      page.getByText(/El dominio es el porcentaje de aciertos en tus últimas 20 preguntas distintas/)
    ).toBeVisible();
    await expect(page.getByRole('heading', { level: 3, name: 'Ejes por repasar' })).toBeVisible();
    await expect(
      page.getByText('Responde más preguntas para ver aquí qué ejes conviene repasar.')
    ).toBeVisible();
    await expect(page.getByRole('heading', { level: 2, name: 'Trámites' })).toBeVisible();
    await expect(page.getByRole('heading', { level: 2, name: 'Tu progreso en este dispositivo' })).toBeVisible();
    await sinViolaciones(page);
  });

  test('cuenta los errores aunque no haya diagnóstico', async ({ page }) => {
    await abrir(page);
    await expect(page.getByRole('link', { name: /por corregir/ })).toHaveCount(0);

    await sembrarRespuestas(page, [
      { preguntaId: 'pedagogico/suelta-1', correcta: false },
      { preguntaId: 'lectura-critica/rio-2', correcta: false },
      // Ya no está en el banco: no cuenta.
      { preguntaId: 'pedagogico/retirada', correcta: false },
    ]);
    await abrir(page);
    const primera = page.locator('.acciones-hoy').getByRole('listitem').first().getByRole('link');
    await expect(primera).toHaveText('Tienes 2 preguntas por corregir');
    await expect(primera).toHaveAttribute('href', /\/entrenar\/errores\/$/);
    await expect(page.getByRole('link', { name: /Haz el diagnóstico/ })).toBeVisible();

    await sembrarRespuestas(page, [{ preguntaId: 'pedagogico/suelta-1', correcta: true }]);
    await abrir(page);
    await expect(primera).toHaveText('Tienes 1 pregunta por corregir');
  });

  test('después de practicar se ve el avance', async ({ page }) => {
    await practicar(page, 'lectura-critica', true);
    await page.goto('./entrenar/');
    const fila = page.locator('.lista-dominio').getByRole('listitem').filter({ hasText: 'Lectura crítica' });
    await expect(fila).toContainText('Sin datos todavía (3 de 5 preguntas)');
  });

  test('después del diagnóstico el plan practica el componente con menos aciertos en él', async ({ page }) => {
    // Bien todo, salvo razonamiento cuantitativo. Con unas 3 o 4 preguntas por componente ninguno llega al
    // mínimo del dominio (5), así que el plan se guía por el diagnóstico (regla R8).
    await page.goto('./entrenar/diagnostico/');
    await expect(page.locator('.prueba-contenedor')).toHaveAttribute('data-listo', 'true');
    await page.getByRole('button', { name: 'Empezar el diagnóstico' }).click();
    const titulo = page.getByRole('heading', { level: 2, name: /^Pregunta 1 de \d+$/ });
    await expect(titulo).toBeVisible();
    const total = Number((await titulo.textContent())!.match(/de (\d+)/)![1]);
    for (let n = 1; n <= total; n++) {
      await expect(page.getByRole('heading', { level: 2, name: `Pregunta ${n} de ${total}` })).toBeVisible();
      const id = (await page.locator('article[data-pregunta]').getAttribute('data-pregunta'))!;
      const componente = id.split('/')[0];
      const p = ampliar(bancoPara(componente as never)).preguntas.find((x) => x.id === id)!;
      const acertar = componente !== 'razonamiento-cuantitativo';
      const opcion = p.opciones.find((o) => (o.id === p.clave) === acertar)!;
      await page.getByRole('radio', { name: new RegExp(opcion.texto.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')) }).check();
      if (n < total) await page.getByRole('button', { name: 'Siguiente' }).click();
    }
    await page.getByRole('button', { name: 'Terminar y calificar' }).click();
    await expect(page.getByRole('heading', { level: 2, name: 'Resultado' })).toBeVisible();

    await abrir(page);
    await expect(
      page.getByRole('link', { name: 'Practica Razonamiento cuantitativo: en el diagnóstico acertaste 0 %.' })
    ).toHaveAttribute('href', /\/entrenar\/practica\/razonamiento-cuantitativo\/$/);
    const dominio = page.locator('.lista-dominio');
    await expect(
      dominio.getByRole('listitem').filter({ hasText: 'Razonamiento cuantitativo' })
    ).toContainText(/Sin datos todavía \(\d de 5 preguntas\) · diagnóstico: 0 %/);
    await expect(dominio.getByRole('listitem').filter({ hasText: 'Lectura crítica' })).toContainText(
      '· diagnóstico: 100 %'
    );
    await sinViolaciones(page);
  });

  test('con preguntas omitidas en el diagnóstico Mi ruta muestra el porcentaje del resultado', async ({ page }) => {
    // Lectura crítica: solo la primera, bien; las demás sin responder. Razonamiento cuantitativo: todo
    // sin responder. El resto, bien. Mi ruta debe dar los mismos porcentajes que la pantalla de resultado.
    await page.goto('./entrenar/diagnostico/');
    await expect(page.locator('.prueba-contenedor')).toHaveAttribute('data-listo', 'true');
    await page.getByRole('button', { name: 'Empezar el diagnóstico' }).click();
    const titulo = page.getByRole('heading', { level: 2, name: /^Pregunta 1 de \d+$/ });
    await expect(titulo).toBeVisible();
    const total = Number((await titulo.textContent())!.match(/de (\d+)/)![1]);
    let lecturaRespondida = false;
    for (let n = 1; n <= total; n++) {
      await expect(page.getByRole('heading', { level: 2, name: `Pregunta ${n} de ${total}` })).toBeVisible();
      const id = (await page.locator('article[data-pregunta]').getAttribute('data-pregunta'))!;
      const componente = id.split('/')[0];
      let responder = componente !== 'razonamiento-cuantitativo';
      if (componente === 'lectura-critica') {
        responder = !lecturaRespondida;
        lecturaRespondida = true;
      }
      if (responder) {
        const p = ampliar(bancoPara(componente as never)).preguntas.find((x) => x.id === id)!;
        const opcion = p.opciones.find((o) => o.id === p.clave)!;
        await page.getByRole('radio', { name: new RegExp(opcion.texto.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')) }).check();
      }
      if (n < total) await page.getByRole('button', { name: 'Siguiente' }).click();
    }
    await page.getByRole('button', { name: 'Terminar y calificar' }).click();
    await page.getByRole('button', { name: 'Sí, terminar ahora' }).click();
    await expect(page.getByRole('heading', { level: 2, name: 'Resultado' })).toBeVisible();

    const tabla = page.getByRole('table', { name: 'Resultado por componente' });
    const porcentajeEn = async (nombre: string) =>
      (await tabla.getByRole('row', { name: new RegExp(`^${nombre}`) }).getByRole('cell').last().textContent())!.trim();
    const lectura = await porcentajeEn('Lectura crítica');
    const razonamiento = await porcentajeEn('Razonamiento cuantitativo');
    expect(lectura).not.toBe('100 %');
    expect(razonamiento).toBe('0 %');

    await abrir(page);
    const dominio = page.locator('.lista-dominio');
    await expect(dominio.getByRole('listitem').filter({ hasText: 'Lectura crítica' })).toContainText(
      `· diagnóstico: ${lectura}`
    );
    await expect(dominio.getByRole('listitem').filter({ hasText: 'Razonamiento cuantitativo' })).toContainText(
      `· diagnóstico: ${razonamiento}`
    );
    await expect(
      page.getByRole('link', { name: 'Practica Razonamiento cuantitativo: en el diagnóstico acertaste 0 %.' })
    ).toBeVisible();
  });

  test('con los ejes bien respondidos lo dice', async ({ page }) => {
    await practicar(page, 'pedagogico', true);
    await abrir(page);
    await expect(page.getByText('Ningún eje con datos está por debajo de 2/3 de aciertos.')).toBeVisible();
    await expect(page.getByRole('list', { name: 'Ejes por repasar' })).toHaveCount(0);
  });

  test('un eje fallado en 5 preguntas aparece en "Ejes por repasar" y abre el cuestionario con él marcado', async ({
    page,
  }) => {
    await practicar(page, 'pedagogico', false);
    await abrir(page);
    const pedagogia = page.getByRole('listitem').filter({ hasText: 'Pedagogía y normativa' }).first();
    await expect(pedagogia).toContainText('0 %');

    const ejes = page.getByRole('list', { name: 'Ejes por repasar' });
    await expect(ejes.getByRole('listitem').filter({ hasText: 'Evaluación del aprendizaje' })).toHaveText(
      'Evaluación del aprendizaje: 0 de 2 (Pedagogía y normativa)'
    );
    const enlaceEje = ejes.getByRole('link', { name: new RegExp(EJE_A_REPASAR.nombre) });
    await expect(enlaceEje).toBeVisible();
    await expect(enlaceEje).toHaveAttribute(
      'href',
      /\/entrenar\/cuestionario\/\?componente=pedagogico&eje=pedagogia-y-didactica$/
    );
    await sinViolaciones(page);

    await enlaceEje.click();
    await expect(page.locator('.cuestionario-contenedor')).toHaveAttribute('data-listo', 'true');
    await expect(
      page.getByRole('group', { name: 'Pedagogía y normativa', exact: true }).getByRole('checkbox', {
        name: EJE_A_REPASAR.nombre,
      })
    ).toBeChecked();
  });

  test('un eje por repasar suma la lección que explica lo fallado', async ({ page }) => {
    const leccion = { id: 'aprende/pedagogico/didactica', titulo: 'Didáctica' };
    await usarBancoDePrueba(page, (b) => {
      const ampliado = ampliar(b);
      return { ...ampliado, preguntas: ampliado.preguntas.map((p) => (p.caso ? p : { ...p, leccion })) };
    });
    await practicar(page, 'pedagogico', false);
    await abrir(page);
    const eje = page
      .getByRole('list', { name: 'Ejes por repasar' })
      .getByRole('listitem')
      .filter({ hasText: EJE_A_REPASAR.nombre });
    await expect(eje.getByRole('link', { name: EJE_A_REPASAR.nombre })).toHaveAttribute('href', /\/cuestionario\//);
    await expect(eje.getByRole('link', { name: 'Aprende este tema: Didáctica' })).toHaveAttribute(
      'href',
      /\/aprende\/pedagogico\/didactica\/$/
    );
    await sinViolaciones(page);
  });

  test('borrar mi progreso pide confirmación y vacía el avance', async ({ page }) => {
    await practicar(page, 'lectura-critica', true);
    await abrir(page);
    const fila = page.locator('.lista-dominio').getByRole('listitem').filter({ hasText: 'Lectura crítica' });
    await expect(fila).toContainText('(3 de 5 preguntas)');

    await page.getByRole('button', { name: 'Borrar mi progreso' }).click();
    await expect(
      page.getByText('Esto borra tus respuestas y repasos de este navegador. No se puede deshacer.')
    ).toBeVisible();
    await expect(fila).toContainText('(3 de 5 preguntas)');
    await page.getByRole('button', { name: 'Sí, borrar' }).click();
    await expect(fila).toContainText('(0 de 5 preguntas)');
    await expect(page.getByRole('link', { name: /Haz el diagnóstico/ })).toBeVisible();
  });

  test('borrar mi progreso también borra las pruebas en curso', async ({ page }) => {
    await page.goto('./entrenar/simulacro/');
    await expect(page.locator('.prueba-contenedor')).toHaveAttribute('data-listo', 'true');
    await page.getByRole('button', { name: 'Empezar el simulacro' }).click();
    await page.locator('input[type="radio"]').first().check();
    await page.reload();
    await expect(page.locator('.prueba-contenedor')).toHaveAttribute('data-listo', 'true');
    await expect(page.getByRole('button', { name: 'Empezar el simulacro' })).toHaveCount(0);

    await abrir(page);
    await page.getByRole('button', { name: 'Borrar mi progreso' }).click();
    await page.getByRole('button', { name: 'Sí, borrar' }).click();
    await expect(page.getByText('Tu progreso se borró de este navegador.')).toBeVisible();

    await page.goto('./entrenar/simulacro/');
    await expect(page.locator('.prueba-contenedor')).toHaveAttribute('data-listo', 'true');
    await expect(page.getByRole('button', { name: 'Empezar el simulacro' })).toBeVisible();
  });

  test('la cuenta regresiva usa la hora de Colombia', async ({ page }) => {
    // 03:00 UTC del 21 de noviembre son las 22:00 del 20 en Bogotá: faltan 254 días, no 253.
    await page.clock.setFixedTime(new Date('2026-11-21T03:00:00Z'));
    await page.goto('./entrenar/');
    await expect(page.locator('.mi-ruta')).toHaveAttribute('data-listo', 'true');
    await expect(page.getByText(/Faltan 254 días/)).toBeVisible();
  });

  test('con perfil guardado muestra el rango de antecedentes', async ({ page }) => {
    await page.addInitScript(() => {
      localStorage.setItem(
        'cd:perfil-antecedentes:v1',
        JSON.stringify({
          titulosEducacion: [],
          titulosOtrasAreas: ['profesional'],
          saberProQuintil: null,
          segundaLenguaB2: false,
          cursosFormacion: 0,
          aniosDocenciaRelacionada: 0,
          aniosDocenciaUniversitaria: 2,
          aniosOtrosCargosDocentes: 0,
          aniosProyectosEducativos: 0,
        })
      );
    });
    await abrir(page);
    await expect(page.getByText(/Antecedentes: entre .+ y .+ de 100 según tu calculadora\./)).toBeVisible();
  });

  test('Mi ruta muestra el ritmo y sugiere velocidad', async ({ page }) => {
    await sembrarRitmo(page, 'razonamiento-cuantitativo', 180_000);
    await expect(page.getByText('Razonamiento cuantitativo: 3 min por pregunta · meta 2')).toBeVisible();
    await expect(page.getByText('Pedagogía y normativa: aún no hay tiempos suficientes')).toBeVisible();
    await expect(page.getByText(/Las que tardaron más de 15 minutos no cuentan\./)).toBeVisible();
    const enlaceVelocidad = page.getByRole('link', { name: /Haz una ronda de cálculo rápido: vas a 3 min por pregunta y la meta es 2\./ });
    await expect(enlaceVelocidad).toHaveAttribute('href', /calculo-rapido\/$/);
    await enlaceVelocidad.click();
    await expect(page).toHaveURL(/entrenar\/calculo-rapido\/$/);
  });

  test('la sugerencia de velocidad de otro componente abre la prueba escrita', async ({ page }) => {
    await sembrarRitmo(page, 'pedagogico', 240_000);
    await expect(page.getByText('Pedagogía y normativa: 4 min por pregunta · meta 2')).toBeVisible();
    await page.getByRole('link', { name: /Haz un cuestionario con tiempo de Pedagogía y normativa/ }).click();
    await expect(page.locator('.cuestionario-contenedor')).toHaveAttribute('data-listo', 'true');
    await expect(page.getByRole('radio', { name: 'Prueba escrita' })).toBeChecked();
    await expect(
      page.getByRole('group', { name: 'Pedagogía y normativa', exact: true }).getByRole('checkbox', { name: 'Incluir Pedagogía y normativa' })
    ).toBeChecked();
    await expect(
      page.getByRole('group', { name: 'Lectura crítica', exact: true }).getByRole('checkbox', { name: 'Incluir Lectura crítica' })
    ).not.toBeChecked();
  });

  test('sin violaciones WCAG', async ({ page }) => {
    await practicar(page, 'lectura-critica', true);
    await abrir(page);
    await page.getByRole('button', { name: 'Borrar mi progreso' }).click();
    await sinViolaciones(page);
  });
});

test.describe('Mi ruta sin javascript', () => {
  test.use({ javaScriptEnabled: false });

  test('sin JavaScript avisa', async ({ page }) => {
    await page.goto('./entrenar/');
    expect(await page.content()).toContain('Mi ruta necesita JavaScript');
  });
});

test('la copia del progreso pasa a otro dispositivo, sin borrar lo que haya', async ({ page, browser, baseURL }) => {
  await sembrarRitmo(page, 'pedagogico', 60_000);
  const descarga = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Guardar una copia' }).click();
  const archivo = await (await descarga).path();

  const otro = await browser.newContext({ baseURL });
  const pagina = await otro.newPage();
  await abrir(pagina);
  await expect(pagina.getByText('Sin datos todavía').first()).toBeVisible();
  await pagina.getByLabel('Cargar una copia').setInputFiles({ name: 'foto.json', mimeType: 'application/json', buffer: Buffer.from('{}') });
  await expect(pagina.getByText('Ese archivo no es una copia de tu progreso.')).toBeVisible();
  await pagina.getByLabel('Cargar una copia').setInputFiles(archivo);
  await expect(pagina.getByText('Copia cargada: 6 respuestas nuevas.')).toBeVisible();
  await pagina.reload();
  await expect(pagina.locator('.lista-dominio')).toContainText('100 %');
  await otro.close();
});
