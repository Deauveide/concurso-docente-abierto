import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { parse } from 'yaml';

// El entrenamiento del CAR en la publicación combinada (dist-publicacion/car/), con su contenido real.
const DOCENTE = '/concurso-docente-abierto/';
const CAR = '/concurso-docente-abierto/car/';
const COMPONENTES = ['comportamentales', 'base-comun', 'territorio-ambiente'];
const DIR = join('concursos', 'car-2026', 'contenido', 'preguntas');

interface Pregunta {
  clave: string;
  leccion?: string;
  ejes: string[];
  opciones: { id: string; texto: string; justificacion: string }[];
}
/** La pregunta tal como está en su YAML; `id` es `<componente>/<slug>`. */
const pregunta = (id: string) => parse(readFileSync(join(DIR, `${id}.yaml`), 'utf8')) as Pregunta;

async function sinViolaciones(page: Page) {
  const resultado = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa']).analyze();
  const resumen = resultado.violations.map((v) => ({
    regla: v.id,
    nodos: v.nodes.map((n) => `${n.target.join(' ')} :: ${(n.failureSummary ?? '').split('\n').slice(0, 3).join(' | ')}`),
  }));
  expect(resumen).toEqual([]);
}

/** Las lecciones que enseñan un tema, en el orden en que salen en Aprende dentro de su componente. */
const LECCIONES = [
  { componente: 'base-comun', id: 'aprende/base-comun/educacion-ambiental', titulo: 'Educación ambiental y participación' },
  { componente: 'territorio-ambiente', id: 'aprende/territorio-ambiente/conceptos-tecnicos', titulo: 'Conceptos técnicos: de la visita a la conclusión' },
  { componente: 'territorio-ambiente', id: 'aprende/territorio-ambiente/ordenar-el-territorio', titulo: 'Ordenar el territorio: POT, planes parciales y suelo rural' },
];

const TODAS = COMPONENTES.flatMap((componente) =>
  readdirSync(join(DIR, componente)).map((archivo) => ({ componente, id: `${componente}/${archivo.replace(/\.yaml$/, '')}` }))
);

async function abrirMiRuta(page: Page) {
  await page.goto(`${CAR}entrenar/`);
  await expect(page.locator('.mi-ruta')).toHaveAttribute('data-listo', 'true');
}

/** Guarda una respuesta de práctica por pregunta, como si se hubieran respondido ese día. */
async function guardarRespuestas(page: Page, preguntas: typeof TODAS, correcta: boolean, instante: number) {
  const intentos = preguntas.map(({ componente, id }) => ({
    preguntaId: id,
    componente,
    opcion: correcta ? pregunta(id).clave : 'a',
    correcta,
    fecha: new Date(instante).toISOString().slice(0, 10),
    instante,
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
}

async function abrirPrueba(page: Page, ruta: string) {
  await page.goto(ruta);
  await expect(page.locator('.prueba-contenedor')).toHaveAttribute('data-listo', 'true');
}

test.describe('entrenamiento CAR', () => {
  test.use({ serviceWorkers: 'block' });

  test('la navegación y la portada llevan a Entrenar', async ({ page }) => {
    await page.goto(CAR);
    await expect(page.getByRole('navigation').getByRole('link', { name: 'Entrenar' })).toHaveAttribute('href', `${CAR}entrenar/`);
    await expect(page.getByRole('main').locator(`a[href="${CAR}entrenar/"]`).first()).toBeVisible();
    await sinViolaciones(page);
  });

  for (const componente of COMPONENTES) {
    test(`practica ${componente}: caso, respuesta correcta y justificación de las tres opciones`, async ({ page }) => {
      await page.goto(`${CAR}entrenar/practica/${componente}/`);
      await expect(page.locator('.practica-contenedor')).toHaveAttribute('data-listo', 'true');
      // Tres casos de tres: el tamaño que viene elegido en el paquete.
      await expect(page.getByRole('heading', { level: 2 }).first()).toHaveText('Pregunta 1 de 9');

      const id = (await page.locator('article[data-pregunta]').getAttribute('data-pregunta'))!;
      const { clave } = pregunta(id);
      await page.locator(`article[data-pregunta] input[type="radio"][value="${clave}"]`).check();
      await page.getByRole('button', { name: 'Responder' }).click();
      await expect(page.getByText('¡Correcto!')).toBeVisible();
      await expect(page.locator('ul.justificaciones li')).toHaveCount(3);
      await sinViolaciones(page);
    });
  }

  test('el simulacro trae nueve preguntas por componente y no compara con el mínimo de 65,00', async ({ page }) => {
    await abrirPrueba(page, `${CAR}entrenar/simulacro/`);
    await expect(page.locator('p.formato').first()).toContainText('Formato provisional');
    await expect(page.getByText('27 preguntas · 54 minutos')).toBeVisible();
    await expect(page.getByText(/El banco todavía no alcanza/)).toHaveCount(0);
    await page.getByRole('button', { name: 'Empezar el simulacro' }).click();
    await expect(page.getByRole('timer')).toBeVisible();
    for (let i = 1; i <= 27; i++) {
      await expect(page.getByRole('heading', { level: 2, name: `Pregunta ${i} de 27` })).toBeVisible();
      await page.locator('article[data-pregunta] input[type="radio"]').first().check();
      if (i < 27) await page.getByRole('button', { name: 'Siguiente' }).click();
    }
    await page.getByRole('button', { name: 'Terminar y calificar' }).click();

    const tabla = page.getByRole('table', { name: 'Resultado por componente' });
    await expect(tabla.locator('tbody tr')).toHaveCount(3);
    await expect(page.getByText(/se aprueba con/)).toHaveCount(0);
    await sinViolaciones(page);
  });

  test('el diagnóstico habla de tres componentes y Mi ruta recoge el avance', async ({ page }) => {
    await abrirPrueba(page, `${CAR}entrenar/diagnostico/`);
    await expect(page.locator('meta[name="description"]')).toHaveAttribute('content', /los tres componentes/);
    await page.getByRole('button', { name: 'Empezar el diagnóstico' }).click();
    await expect(page.getByRole('heading', { level: 2, name: 'Pregunta 1 de 18' })).toBeVisible();
    for (let i = 1; i <= 18; i++) {
      await page.locator('article[data-pregunta] input[type="radio"]').first().check();
      if (i < 18) await page.getByRole('button', { name: 'Siguiente' }).click();
    }
    await page.getByRole('button', { name: 'Terminar y calificar' }).click();
    await expect(page.getByRole('heading', { level: 2, name: 'Resultado' })).toBeVisible();

    await page.goto(`${CAR}entrenar/`);
    await expect(page.locator('.mi-ruta')).toHaveAttribute('data-listo', 'true');
    // Las comportamentales no eliminan: el título no dice "eliminatoria".
    await expect(page.getByRole('heading', { level: 2, name: 'Pruebas escritas' })).toBeVisible();
    await expect(page.getByText(/eliminatoria/)).toHaveCount(0);
    await expect(page.locator('.lista-dominio').first().getByRole('listitem')).toHaveCount(3);
    await expect(page.getByRole('main')).not.toContainText(/docente/i);
    await sinViolaciones(page);
  });

  test('con todas las preguntas falladas, Mi ruta señala ejes', async ({ page }) => {
    await abrirMiRuta(page);
    await guardarRespuestas(page, TODAS, false, 1_795_000_000_000);
    await abrirMiRuta(page);
    await expect(page.getByRole('link', { name: `Tienes ${TODAS.length} preguntas por corregir` })).toBeVisible();
    const ejes = page.getByRole('list', { name: 'Ejes por repasar' }).getByRole('listitem');
    await expect(ejes.first()).toContainText(/: 0 de \d+ \(/);
  });

  for (const [componente, eje] of [['base-comun', 'educacion-ambiental'], ['territorio-ambiente', 'conceptos-tecnicos']] as const) {
  test(`quien ya respondió todo lo demás recibe primero las preguntas de ${eje} y conserva su avance`, async ({ page }) => {
    const esDelTema = (id: string) => pregunta(id).ejes.includes(eje);
    const anteriores = TODAS.filter((p) => !esDelTema(p.id));
    await abrirMiRuta(page);
    await guardarRespuestas(page, anteriores, true, Date.now());
    await abrirMiRuta(page);
    await expect(page.locator('.lista-dominio').first()).not.toContainText('Sin datos todavía');
    await page.goto(`${CAR}entrenar/practica/${componente}/`);
    await expect(page.locator('.practica-contenedor')).toHaveAttribute('data-listo', 'true');
    const id = (await page.locator('article[data-pregunta]').getAttribute('data-pregunta'))!;
    expect(esDelTema(id), id).toBe(true);
  });
  }

  for (const { componente, id: LECCION, titulo } of LECCIONES) {
  test(`«${titulo}» está en Aprende, después de «qué evalúa», y deja responder tres preguntas suyas`, async ({ page }) => {
    await page.goto(`${CAR}aprende/`);
    const enlaces = await page.locator(`main a[href*="/aprende/${componente}/"]`).evaluateAll((as) => as.map((a) => a.getAttribute('href')));
    const suyas = LECCIONES.filter((l) => l.componente === componente).map((l) => `${CAR}${l.id}/`);
    expect(enlaces).toEqual([`${CAR}aprende/${componente}/que-evalua/`, ...suyas]);

    await page.goto(`${CAR}${LECCION}/`);
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(titulo);
    await expect(page.locator('.practica-leccion')).toHaveAttribute('data-listo', 'true');
    // A 375 px la tabla no parte palabras ni necesita desplazarse.
    await page.setViewportSize({ width: 375, height: 800 });
    for (const tabla of await page.locator('main table').all()) {
      await expect(tabla).toHaveCSS('overflow-wrap', 'normal');
      expect(await tabla.evaluate((t) => t.parentElement!.scrollWidth - t.parentElement!.clientWidth)).toBe(0);
    }
    for (const boton of ['Siguiente pregunta', 'Siguiente pregunta', 'Ver resultado']) {
      const id = (await page.locator('article[data-pregunta]').getAttribute('data-pregunta'))!;
      expect(pregunta(id).leccion, id).toBe(LECCION);
      await page.locator(`article[data-pregunta] input[type="radio"][value="${pregunta(id).clave}"]`).check();
      await page.getByRole('button', { name: 'Responder' }).click();
      await page.getByRole('button', { name: boton }).click();
    }
    await expect(page.getByRole('heading', { name: 'Resultado de la ronda' })).toBeVisible();
  });

  test(`al fallar una pregunta suya, la práctica lleva a «${titulo}» y no a otra lección`, async ({ page }) => {
    await abrirMiRuta(page);
    await guardarRespuestas(page, TODAS.filter((p) => pregunta(p.id).leccion !== LECCION), true, Date.now());
    await page.goto(`${CAR}entrenar/practica/${componente}/`);
    await expect(page.locator('.practica-contenedor')).toHaveAttribute('data-listo', 'true');
    const id = (await page.locator('article[data-pregunta]').getAttribute('data-pregunta'))!;
    const mala = pregunta(id).opciones.find((o) => o.id !== pregunta(id).clave)!.id;
    await page.locator(`article[data-pregunta] input[type="radio"][value="${mala}"]`).check();
    await page.getByRole('button', { name: 'Responder' }).click();
    await expect(page.getByRole('link', { name: /^Aprende este tema: / })).toHaveCount(1);
    await expect(page.getByRole('link', { name: `Aprende este tema: ${titulo}` })).toHaveAttribute('href', `${CAR}${LECCION}/`);
  });
  }

  test('el progreso se guarda en el almacén del CAR y no en el docente', async ({ page }) => {
    await page.goto(`${CAR}entrenar/practica/base-comun/`);
    await expect(page.locator('.practica-contenedor')).toHaveAttribute('data-listo', 'true');
    await page.locator('input[type="radio"]').first().check();
    await page.getByRole('button', { name: 'Responder' }).click();
    await expect(page.locator('.retroalimentacion')).toBeVisible();

    const bases = () => page.evaluate(async () => (await indexedDB.databases()).map((bd) => bd.name ?? ''));
    await expect.poll(bases).toContain('car-2026-progreso');
    expect(await bases()).not.toContain('cd-progreso');
    const claves = await page.evaluate(() => Object.keys(localStorage));
    for (const clave of claves) expect(clave, `clave de localStorage "${clave}"`).toMatch(/^car-2026:/);

    // Al abrir el docente en el mismo navegador, su Mi ruta sigue sin datos.
    await page.goto(`${DOCENTE}entrenar/`);
    await expect(page.locator('.mi-ruta')).toHaveAttribute('data-listo', 'true');
    await expect(page.locator('.lista-dominio').first()).toContainText('Sin datos todavía (0 de');
  });

  test('las lecciones y las páginas de práctica no se salen a 375 px ni tienen fallas de accesibilidad', async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 812 });
    const rutas = ['aprende/', 'entrenar/', 'entrenar/repaso/', 'entrenar/errores/', 'entrenar/cuestionario/', 'acerca/', ...COMPONENTES.map((c) => `aprende/${c}/que-evalua/`), ...LECCIONES.map((l) => `${l.id}/`)];
    for (const ruta of rutas) {
      await page.goto(`${CAR}${ruta}`);
      expect(await page.evaluate(() => document.documentElement.scrollWidth), ruta).toBeLessThanOrEqual(375);
      await sinViolaciones(page);
    }
  });
});

test.describe('entrenamiento CAR sin conexión', () => {
  test('la práctica abre y califica sin conexión', async ({ page, context }) => {
    await page.goto(CAR);
    const banco = `${CAR}entrenar/banco/base-comun.json`;
    // expect.poll y no waitForFunction: con una función async, waitForFunction no espera a que dé true.
    await expect
      .poll(
        () =>
          page.evaluate(async (ruta) => {
            const registro = await navigator.serviceWorker.getRegistration();
            if (registro?.active?.state !== 'activated' || navigator.serviceWorker.controller === null) return false;
            for (const nombre of await caches.keys()) {
              const claves = await (await caches.open(nombre)).keys();
              if (claves.some((c) => new URL(c.url).pathname === ruta)) return true;
            }
            return false;
          }, banco),
        { timeout: 30_000 },
      )
      .toBe(true);
    await context.setOffline(true);
    await page.goto(`${CAR}entrenar/practica/base-comun/`);
    await expect(page.locator('.practica-contenedor')).toHaveAttribute('data-listo', 'true');
    await page.locator('input[type="radio"]').first().check();
    await page.getByRole('button', { name: 'Responder' }).click();
    await expect(page.locator('ul.justificaciones li')).toHaveCount(3);

    for (const { id } of LECCIONES) {
      await page.goto(`${CAR}${id}/`);
      await expect(page.locator('.practica-leccion')).toHaveAttribute('data-listo', 'true');
      await page.locator('input[type="radio"]').first().check();
      await page.getByRole('button', { name: 'Responder' }).click();
      await expect(page.locator('ul.justificaciones li')).toHaveCount(3);
    }
    await context.setOffline(false);
  });
});
