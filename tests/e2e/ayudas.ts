import { expect, type Page } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import type { BancoComponente } from '../../src/lib/banco';
import type { ComponentePractica } from '../../src/lib/esquemas';
import type { Intento } from '../../src/lib/progreso';
import { TARJETAS_PRUEBA, bancoPara } from './datos/banco-prueba';

export async function usarBancoDePrueba(
  page: Page,
  cambiar?: (b: BancoComponente) => BancoComponente
): Promise<void> {
  await page.route('**/entrenar/banco/*.json', async (route) => {
    const url = route.request().url();
    const match = /\/entrenar\/banco\/([^./]+)\.json/.exec(url);
    const componente = (match ? match[1] : 'lectura-critica') as ComponentePractica;
    let banco = bancoPara(componente);
    if (cambiar) {
      banco = cambiar(banco);
    }
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify(banco),
    });
  });

  await page.route('**/entrenar/tarjetas.json', async (route) => {
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify(TARJETAS_PRUEBA),
    });
  });
}

/** Lee los intentos guardados en IndexedDB (la misma base que usa progreso.ts). */
export async function intentosGuardados(page: Page): Promise<Intento[]> {
  return page.evaluate(
    () =>
      new Promise((resolve, reject) => {
        const pedido = indexedDB.open('cd-progreso');
        pedido.onerror = () => reject(pedido.error);
        pedido.onsuccess = () => {
          const lectura = pedido.result.transaction('datos').objectStore('datos').get('intentos:v1');
          lectura.onsuccess = () => resolve(lectura.result ?? []);
          lectura.onerror = () => reject(lectura.error);
        };
      })
  );
}

export async function sinViolaciones(page: Page): Promise<void> {
  const resultado = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
    .analyze();
  expect(resultado.violations).toEqual([]);
}

/** Elige una opción de la pregunta en pantalla, la correcta o una que no lo es, sin responder todavía. */
export async function elegirOpcion(page: Page, acertar: boolean): Promise<void> {
  const id = (await page.locator('article[data-pregunta]').getAttribute('data-pregunta'))!;
  // Las preguntas que agrega una prueba copian las del banco: la clave se busca por el texto de las opciones.
  const textos = await page.locator('article[data-pregunta] .opcion-texto').allTextContents();
  const p = bancoPara(id.split('/')[0] as ComponentePractica).preguntas.find((x) =>
    x.opciones.every((o) => textos.some((t) => t.includes(o.texto)))
  )!;
  const valores = p.opciones.filter((o) => (o.id === p.clave) === acertar).map((o) => o.id);
  await page.locator(`article[data-pregunta] input[type="radio"][value="${valores[0]}"]`).click();
}

/** Responde la pregunta en pantalla, bien o mal, y espera su retroalimentación. */
export async function responder(page: Page, acertar: boolean): Promise<void> {
  await elegirOpcion(page, acertar);
  await page.getByRole('button', { name: 'Responder' }).click();
  await expect(page.locator('.retroalimentacion')).toBeVisible();
}

export async function abrirPractica(page: Page, componente: string): Promise<void> {
  await page.goto(`./entrenar/practica/${componente}/`);
  await expect(page.locator('.practica-contenedor')).toHaveAttribute('data-listo', 'true');
}

/** Hace una ronda completa de práctica del componente, con todas bien o todas mal. */
export async function practicar(page: Page, componente: string, acertar: boolean): Promise<void> {
  await abrirPractica(page, componente);
  const titulo = await page.getByRole('heading', { level: 2 }).textContent();
  const total = Number(/de (\d+)/.exec(titulo!)![1]);
  for (let n = 1; n <= total; n++) {
    await responder(page, acertar);
    await page.getByRole('button', { name: n === total ? 'Ver resultado' : 'Siguiente pregunta' }).click();
  }
}

/** Agrega respuestas a las guardadas, de la más antigua a la más reciente, todas del 20 de noviembre de 2026. */
export async function sembrarRespuestas(
  page: Page,
  respuestas: readonly { preguntaId: string; correcta: boolean }[]
): Promise<void> {
  // Abrir una página con progreso crea la base y su almacén.
  await page.goto('./entrenar/');
  await expect(page.locator('.mi-ruta')).toHaveAttribute('data-listo', 'true');
  const previos = await intentosGuardados(page);
  const nuevos: Intento[] = respuestas.map((r, i) => ({
    preguntaId: r.preguntaId,
    componente: r.preguntaId.split('/')[0] as ComponentePractica,
    opcion: 'a',
    correcta: r.correcta,
    fecha: '2026-11-20',
    instante: Date.parse('2026-11-20T15:00:00Z') + (previos.length + i) * 1000,
    modo: 'practica',
  }));
  await page.evaluate(
    (intentos) =>
      new Promise<void>((resolve, reject) => {
        const pedido = indexedDB.open('cd-progreso');
        pedido.onerror = () => reject(pedido.error);
        pedido.onsuccess = () => {
          const tx = pedido.result.transaction('datos', 'readwrite');
          tx.objectStore('datos').put(intentos, 'intentos:v1');
          tx.oncomplete = () => resolve();
          tx.onerror = () => reject(tx.error);
        };
      }),
    [...previos, ...nuevos]
  );
}
